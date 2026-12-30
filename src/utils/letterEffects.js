let audioContext;

export function playLetterEffect(soundEnabled = true, incorrect = false) {
  if (!soundEnabled || typeof window === "undefined") return;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    if (!audioContext || audioContext.state === "closed") {
      audioContext = new AudioContextClass();
    }

    const context = audioContext;
    const play = () => {
      if (context.state !== "running") return;

      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const now = context.currentTime;

      oscillator.type = incorrect ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(incorrect ? 260 : 620, now);
      oscillator.frequency.exponentialRampToValueAtTime(incorrect ? 145 : 470, now + (incorrect ? 0.11 : 0.045));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(incorrect ? 0.075 : 0.07, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (incorrect ? 0.14 : 0.075));

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + (incorrect ? 0.15 : 0.08));
    };

    if (context.state === "suspended") {
      context.resume().then(play).catch(() => {});
    } else {
      play();
    }
  } catch {
    // Audio is a progressive enhancement: unsupported or blocked audio
    // must never interfere with typing.
  }
}
