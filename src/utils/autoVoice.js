import { getStoredInterfaceLanguage } from "../i18n/LanguageContext.jsx";
export function startAutoVoiceCapture({ expectedWord = "", whisperModel = "medium", transcriptionMode = "word", language = "en", onStatus, onText, onError, onNoSpeech, onLevel, silenceMs = 700, maxRecordingMs = 20000, speechConfirmMs = 350, calibrationMs = 500, noSpeechTimeoutMs = 3000, t }) {
  const message = (key, fallback) => typeof t === "function" ? t(key) : fallback;
  let recorder = null;
  let stream = null;
  let audioContext = null;
  let animationFrame = null;
  let stopped = false;
  let cancelled = false;
  let speechStartedAt = 0;
  let speechCandidateAt = 0;
  let lastSoundAt = 0;
  let noiseFloor = 0.004;
  let chunks = [];
  let transcriptionController = null;

  const stop = () => {
    cancelled = true;
    stopped = true;
    transcriptionController?.abort();
    transcriptionController = null;
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    if (recorder && recorder.state !== "inactive") recorder.stop();
    if (stream) stream.getTracks().forEach((track) => track.stop());
    if (audioContext && audioContext.state !== "closed") audioContext.close().catch(() => {});
  };

  const finish = () => {
    if (cancelled || !recorder || recorder.state === "inactive") return;
    stopped = true;
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    recorder.stop();
  };

  const start = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error(message("ui.voice.unsupported", "Audio recording is not supported by this browser. Try Chrome or Edge."));
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
        .find((type) => MediaRecorder.isTypeSupported(type));
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunks = [];
      recorder.ondataavailable = (event) => {
        if (event.data?.size) chunks.push(event.data);
      };
      recorder.onerror = () => {
        if (stopped) return;
        stopped = true;
        stream?.getTracks().forEach((track) => track.stop());
        onStatus?.("idle");
        onError?.(message("ui.voice.recordingFailed", "Could not record audio. Please try again."));
      };
      recorder.onstop = async () => {
        stream?.getTracks().forEach((track) => track.stop());
        if (audioContext && audioContext.state !== "closed") audioContext.close().catch(() => {});
        if (cancelled) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        chunks = [];
        if (!blob.size) {
          onStatus?.("idle");
          onError?.(message("ui.voice.recordingFailed", "Could not record audio. Please try again."));
          return;
        }
        onStatus?.("transcribing");
        console.info("[voice] Sending audio to local Whisper", { bytes: blob.size, mimeType: blob.type || "application/octet-stream", expectedWord });
        try {
          transcriptionController = new AbortController();
          const response = await fetch("/api/transcribe", {
            method: "POST",
            headers: {
              "Content-Type": blob.type || "application/octet-stream",
              ...(transcriptionMode === "sentence" ? {} : { "X-Expected-Word": encodeURIComponent(expectedWord) }),
              "X-Whisper-Model": whisperModel,
              "X-Transcription-Mode": transcriptionMode,
              "X-Transcription-Language": language,
              "X-Interface-Language": getStoredInterfaceLanguage(),
            },
            body: blob,
            signal: transcriptionController.signal,
          });
          const data = await response.json().catch(() => ({}));
          if (cancelled) return;
          if (!response.ok) {
            console.warn("[voice] Local transcription request failed", { status: response.status, detail: data.detail || data.error });
            throw new Error(message("ui.voice.serverError", `Server error ({status}).`).replace("{status}", String(response.status)));
          }
          console.info("[voice] Whisper response", {
            status: response.status,
            engine: data.engine,
            text: data.text,
            expected: data.expected,
            isCorrect: data.is_correct,
            editDistance: data.edit_distance,
          });
          if (!data.text?.trim()) throw new Error(message("ui.voice.notRecognized", "Speech was not recognized. Please try saying it again."));
          if (!cancelled) onText?.(data.text.trim(), data);
        } catch (error) {
          if (!cancelled && error.name !== "AbortError") {
            onError?.(error.message || message("ui.voice.sendFailed", "Could not send audio to local speech recognition."));
          }
        } finally {
          transcriptionController = null;
          if (!cancelled) onStatus?.("idle");
        }
      };

      audioContext = new AudioContext({ latencyHint: "interactive" });
      if (audioContext.state === "suspended") await audioContext.resume();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      recorder.start(250);
      onStatus?.("listening");

      const startedAt = performance.now();
      const monitor = () => {
        if (stopped || !recorder || recorder.state === "inactive") return;
        analyser.getFloatTimeDomainData(samples);
        let energy = 0;
        for (let i = 0; i < samples.length; i++) energy += samples[i] * samples[i];
        const rms = Math.sqrt(energy / samples.length);
        const now = performance.now();
        onLevel?.(Math.min(1, rms * 35));

        // Calibrate ambient noise first, then require a clearly louder sustained voice.
        const elapsed = now - startedAt;
        const calibrating = elapsed < calibrationMs;
        if (!speechStartedAt && calibrating) {
          noiseFloor = noiseFloor * 0.92 + rms * 0.08;
        }
        const speechThreshold = Math.min(0.08, Math.max(0.018, noiseFloor * 3.0));

        if (!speechStartedAt && !calibrating) {
          if (rms > speechThreshold) {
            if (!speechCandidateAt) speechCandidateAt = now;
            if (now - speechCandidateAt >= speechConfirmMs) {
              speechStartedAt = now;
              lastSoundAt = now;
            }
          } else {
            speechCandidateAt = 0;
          }
        } else if (speechStartedAt && rms > speechThreshold * 0.65) {
          lastSoundAt = now;
        } else if (speechStartedAt && now - lastSoundAt >= silenceMs) {
          stopped = true;
          recorder.stop();
          return;
        }

        if (!speechStartedAt && elapsed >= noSpeechTimeoutMs) {
          stopped = true;
          cancelled = true;
          recorder.stop();
          onStatus?.("idle");
          onNoSpeech?.();
          return;
        }
        if (now - startedAt >= maxRecordingMs) {
          stopped = true;
          recorder.stop();
          return;
        }
        animationFrame = requestAnimationFrame(monitor);
      };
      animationFrame = requestAnimationFrame(monitor);
    } catch (error) {
      stopped = true;
      stream?.getTracks().forEach((track) => track.stop());
      onStatus?.("idle");
      onError?.(error.name === "NotAllowedError"
        ? message("ui.voice.permission", "Allow microphone access in your browser.")
        : error.message || message("ui.voice.microphone", "Could not start the microphone. Check the connection."));
    }
  };

  return { start, stop, finish };
}
