import asyncio
import gc
import html
import http.client
import io
import threading
import logging
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
import wave
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import unquote, urlparse

import numpy as np
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import StreamingResponse, JSONResponse
from faster_whisper import WhisperModel
from pydantic import BaseModel, Field
from image_cache import build_image_cache_identity, find_legacy_image_entry

app = FastAPI(title="English Word Trainer Local Whisper API")

BACKEND_ERROR_MESSAGES = {
    "ru": {
        "transcribe": "Не удалось обработать аудиозапись. Проверь микрофон и попробуй ещё раз.",
        "tts": "Не удалось создать аудио. Проверь текст и доступность голосовой модели.",
        "subtitles": "Не удалось получить английские субтитры. Проверь ссылку и доступность субтитров на YouTube.",
        "image": "Не удалось найти или загрузить изображение. Попробуй изменить слово или контекст.",
        "generic": "Не удалось выполнить запрос. Попробуй ещё раз.",
    },
    "uk": {
        "transcribe": "Не вдалося обробити аудіозапис. Перевір мікрофон і спробуй ще раз.",
        "tts": "Не вдалося створити аудіо. Перевір текст і доступність голосової моделі.",
        "subtitles": "Не вдалося отримати англійські субтитри. Перевір посилання та доступність субтитрів на YouTube.",
        "image": "Не вдалося знайти або завантажити зображення. Спробуй змінити слово чи контекст.",
        "generic": "Не вдалося виконати запит. Спробуй ще раз.",
    },
    "en": {
        "transcribe": "Could not process the audio recording. Check your microphone and try again.",
        "tts": "Could not generate audio. Check the text and voice model availability.",
        "subtitles": "Could not retrieve English subtitles. Check the URL and subtitle availability on YouTube.",
        "image": "Could not find or download an image. Try changing the word or context.",
        "generic": "The request could not be completed. Please try again.",
    },
    "is": {
        "transcribe": "Ekki tókst að vinna úr hljóðupptökunni. Athugaðu hljóðnemann og reyndu aftur.",
        "tts": "Ekki tókst að búa til hljóð. Athugaðu textann og hvort talröddin sé tiltæk.",
        "subtitles": "Ekki tókst að sækja enskan texta. Athugaðu slóðina og hvort texti sé tiltækur á YouTube.",
        "image": "Ekki tókst að finna eða hlaða niður mynd. Prófaðu annað orð eða samhengi.",
        "generic": "Ekki tókst að ljúka beiðninni. Reyndu aftur.",
    },
    "de": {
        "transcribe": "Die Audioaufnahme konnte nicht verarbeitet werden. Prüfe das Mikrofon und versuche es erneut.",
        "tts": "Audio konnte nicht erstellt werden. Prüfe den Text und die Verfügbarkeit der Sprachstimme.",
        "subtitles": "Englische Untertitel konnten nicht abgerufen werden. Prüfe den Link und die Verfügbarkeit auf YouTube.",
        "image": "Es konnte kein Bild gefunden oder heruntergeladen werden. Ändere das Wort oder den Kontext.",
        "generic": "Die Anfrage konnte nicht abgeschlossen werden. Bitte versuche es erneut.",
    },
    "fr": {
        "transcribe": "Impossible de traiter l’enregistrement audio. Vérifiez le microphone et réessayez.",
        "tts": "Impossible de générer l’audio. Vérifiez le texte et la disponibilité de la voix.",
        "subtitles": "Impossible de récupérer les sous-titres anglais. Vérifiez le lien et leur disponibilité sur YouTube.",
        "image": "Impossible de trouver ou de télécharger une image. Essayez de modifier le mot ou le contexte.",
        "generic": "La demande n’a pas pu aboutir. Veuillez réessayer.",
    },
}

@app.exception_handler(HTTPException)
async def localized_http_exception(request: Request, exc: HTTPException):
    language = request.headers.get("X-Interface-Language", "en").lower()
    if language not in BACKEND_ERROR_MESSAGES:
        language = "en"
    path = request.url.path
    category = (
        "transcribe" if path == "/api/transcribe"
        else "tts" if path == "/api/tts/is"
        else "subtitles" if path == "/api/youtube-subtitles"
        else "image" if path == "/api/word-image"
        else "generic"
    )
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": BACKEND_ERROR_MESSAGES[language][category]},
        headers=exc.headers,
    )

logger = logging.getLogger("uvicorn.error")

# Keep only the currently selected model in memory to avoid loading Medium and Small together.
_whisper_model = None
_whisper_model_size = None
_whisper_model_lock = threading.Lock()


def get_whisper_model(model_size: str = "medium"):
    global _whisper_model, _whisper_model_size
    if model_size not in {"medium", "small"}:
        model_size = "medium"
    if _whisper_model is None or _whisper_model_size != model_size:
        if _whisper_model is not None:
            _whisper_model = None
            _whisper_model_size = None
            gc.collect()
        try:
            logger.info("Loading Faster-Whisper model: %s (CPU INT8)", model_size)
            _whisper_model = WhisperModel(
                model_size,
                device="cpu",
                compute_type="int8",
            )
            _whisper_model_size = model_size
            logger.info("Faster-Whisper model loaded: %s", model_size)
        except Exception as error:
            raise HTTPException(
                status_code=503,
                detail=f"Не удалось загрузить локальную модель Whisper {model_size}: {error}",
            ) from error
    return _whisper_model


def transcribe_audio_samples(audio_samples, model_size: str, whisper_language: str, expected_word: str, is_sentence_mode: bool):
    """Serialize model loading/inference and consume the lazy segments in the worker thread."""
    with _whisper_model_lock:
        model = get_whisper_model(model_size)
        hotwords = expected_word if not is_sentence_mode and expected_word and len(expected_word) <= 80 else None
        segments, _ = model.transcribe(
            audio_samples,
            language=whisper_language,
            hotwords=hotwords,
            beam_size=1,
            max_new_tokens=128 if is_sentence_mode else 8,
            vad_filter=True,
            condition_on_previous_text=False,
        )
        raw_transcript = " ".join(segment.text.strip() for segment in segments).strip()
        recognized_words = re.findall(r"[^\W\d_]+(?:['’-][^\W\d_]+)*", raw_transcript, flags=re.UNICODE)
        transcript = " ".join(recognized_words if is_sentence_mode else recognized_words[:2])
        return transcript, raw_transcript


def normalize_spoken_word(value: str) -> str:
    """Keep Unicode letters so accented Icelandic, German and French words survive."""
    return re.sub(r"[\W_0-9]", "", value.casefold(), flags=re.UNICODE)


def levenshtein_distance(left: str, right: str) -> int:
    """Return the minimum number of single-character insertions, deletions and substitutions."""
    if len(left) < len(right):
        left, right = right, left
    previous = list(range(len(right) + 1))
    for i, left_char in enumerate(left, start=1):
        current = [i]
        for j, right_char in enumerate(right, start=1):
            current.append(min(
                current[-1] + 1,
                previous[j] + 1,
                previous[j - 1] + (left_char != right_char),
            ))
        previous = current
    return previous[-1]


class IcelandicTTSRequest(BaseModel):
    text: str


_icelandic_voice = None
_icelandic_voice_lock = threading.Lock()


def get_icelandic_voice():
    """Load the local Piper Salka voice once, on the first Icelandic TTS request."""
    global _icelandic_voice
    if _icelandic_voice is None:
        model_path = Path(__file__).resolve().parent / "models" / "is_IS-salka-medium.onnx"
        if not model_path.is_file():
            raise HTTPException(status_code=503, detail=f"Icelandic Piper voice model not found: {model_path}")
        try:
            from piper import PiperVoice
            _icelandic_voice = PiperVoice.load(str(model_path))
            logger.info("Loaded Icelandic Piper voice: %s", model_path.name)
        except Exception as error:
            logger.exception("Failed to load Icelandic Piper voice")
            raise HTTPException(status_code=503, detail=f"Не удалось загрузить голос Piper Salka: {error}") from error
    return _icelandic_voice


@app.post("/api/tts/is")
def synthesize_icelandic(payload: IcelandicTTSRequest):
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Текст для озвучивания пуст.")
    if len(text) > 1000:
        raise HTTPException(status_code=413, detail="Текст слишком длинный для озвучивания.")

    voice = get_icelandic_voice()
    audio_buffer = io.BytesIO()
    try:
        # Piper expects a wave.Wave_write object, not a raw BytesIO buffer.
        with _icelandic_voice_lock:
            with wave.open(audio_buffer, "wb") as wav_file:
                voice.synthesize_wav(text, wav_file)
        audio_buffer.seek(0)
        return StreamingResponse(audio_buffer, media_type="audio/wav", headers={"Cache-Control": "no-store"})
    except HTTPException:
        raise
    except Exception as error:
        logger.exception("Icelandic Piper synthesis failed")
        raise HTTPException(status_code=500, detail=f"Ошибка синтеза речи Piper: {error}") from error


class SubtitleRequest(BaseModel):
    url: str
    startTime: str = "00:00"
    endTime: str = ""


def parse_timestamp(value: str) -> float:
    parts = value.replace(",", ".").split(":")
    try:
        seconds = float(parts[-1])
        minutes = int(parts[-2]) if len(parts) >= 2 else 0
        hours = int(parts[-3]) if len(parts) >= 3 else 0
        return hours * 3600 + minutes * 60 + seconds
    except (ValueError, IndexError):
        return 0.0


def parse_vtt(path: Path) -> list[dict]:
    raw = path.read_text(encoding="utf-8-sig", errors="replace")
    lines = raw.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    cues = []
    current_start = None
    current_end = None
    text_lines = []

    def flush_cue():
        if current_start is None or current_end is None:
            return
        cleaned = [re.sub(r"<[^>]*>", "", line).strip() for line in text_lines]
        cue_text = html.unescape(" ".join(line for line in cleaned if line))
        cue_text = re.sub(r"\s+", " ", cue_text).strip()
        if cue_text:
            cues.append({"start": current_start, "end": current_end, "text": cue_text})

    for line in lines:
        line = line.strip()
        if "-->" in line:
            flush_cue()
            timing = line.split("-->")
            if len(timing) != 2:
                current_start = current_end = None
                text_lines = []
                continue
            start_token = timing[0].strip().split()[0]
            end_token = timing[1].strip().split()[0]
            current_start = parse_timestamp(start_token)
            current_end = parse_timestamp(end_token)
            text_lines = []
        elif current_start is not None and line and not line.startswith(("NOTE", "STYLE", "REGION")):
            text_lines.append(line)

    flush_cue()
    return cues


def normalize_subtitle_cues(cues: list[dict]) -> list[dict]:
    """Collapse YouTube's rolling captions into sentence-level cues."""
    valid = [
        cue for cue in cues
        if float(cue.get("end", 0)) - float(cue.get("start", 0)) > 0.1
        and str(cue.get("text", "")).strip()
    ]
    valid.sort(key=lambda cue: (float(cue["start"]), float(cue["end"])))

    def tokens(value: str) -> list[str]:
        return re.findall(r"[\w]+(?:['’\-][\w]+)*|[.!?]+|[,;:]", value, flags=re.UNICODE)

    def token_key(value: str) -> str:
        return value.casefold().replace("’", "'")

    def join_tokens(values: list[str]) -> str:
        text = " ".join(values)
        return re.sub(r"\s+([.!?,;:])", r"\1", text).strip()

    normalized = []
    previous_tokens = []
    pending_text = ""
    pending_start = None
    pending_end = None

    for cue in valid:
        current_tokens = tokens(str(cue["text"]).strip())
        overlap = 0
        max_overlap = min(len(previous_tokens), len(current_tokens))
        for size in range(max_overlap, 0, -1):
            if [token_key(item) for item in previous_tokens[-size:]] == [
                token_key(item) for item in current_tokens[:size]
            ]:
                overlap = size
                break

        delta = current_tokens[overlap:]
        previous_tokens = current_tokens
        if not delta:
            continue

        delta_text = join_tokens(delta)
        if not delta_text:
            continue
        if not pending_text:
            pending_start = float(cue["start"])
        pending_text = (pending_text + " " + delta_text).strip()
        pending_end = float(cue["end"])

        completed = list(re.finditer(r".*?(?<!\bMr)(?<!\bMrs)(?<!\bMs)(?<!\bDr)(?<!\bSt)(?<!\bJr)(?<!\bSr)(?<!\bvs)(?<!\betc)[.!?]+(?=\s|$)", pending_text, flags=re.IGNORECASE))
        consumed = 0
        for match in completed:
            sentence_text = match.group(0).strip()
            if sentence_text:
                normalized.append({
                    "start": pending_start,
                    "end": pending_end,
                    "text": sentence_text,
                })
            consumed = match.end()

        if consumed:
            pending_text = pending_text[consumed:].strip()
            pending_start = float(cue["start"]) if pending_text else None

    if pending_text:
        normalized.append({
            "start": pending_start if pending_start is not None else float(valid[-1]["start"]),
            "end": pending_end if pending_end is not None else float(valid[-1]["end"]),
            "text": pending_text,
        })

    return [
        cue for cue in normalized
        if cue["end"] > cue["start"] and cue["text"].strip()
    ]


@app.post("/api/transcribe")
async def transcribe_audio(request: Request):
    audio = await request.body()
    if not audio:
        logger.warning("Whisper request received with empty audio body")
        raise HTTPException(status_code=400, detail="Получена пустая аудиозапись.")
    logger.info("Whisper audio received: %d bytes; content-type=%s", len(audio), request.headers.get("content-type", "unknown"))

    try:
        # FFmpeg runs outside the event loop so other API requests remain responsive.
        decoded = await asyncio.to_thread(
            subprocess.run,
            [
                "ffmpeg", "-hide_banner", "-loglevel", "error",
                "-i", "pipe:0",
                "-f", "f32le", "-ac", "1", "-ar", "16000",
                "pipe:1",
            ],
            input=audio,
            capture_output=True,
            timeout=30,
            check=False,
        )
    except FileNotFoundError as error:
        raise HTTPException(status_code=503, detail="FFmpeg не найден. Установи FFmpeg и добавь его в PATH.") from error
    except subprocess.TimeoutExpired as error:
        raise HTTPException(status_code=504, detail="Не удалось декодировать аудиозапись вовремя.") from error

    if decoded.returncode != 0 or not decoded.stdout:
        raise HTTPException(status_code=422, detail="Не удалось прочитать аудиозапись. Попробуй записать ответ ещё раз.")

    audio_samples = np.frombuffer(decoded.stdout, dtype=np.float32)
    if audio_samples.size < 1600:
        logger.warning("Whisper audio too short: %d samples", audio_samples.size)
        raise HTTPException(status_code=422, detail="Запись слишком короткая. Произнеси слово ещё раз.")

    requested_model = request.headers.get("x-whisper-model", "medium").strip().lower()
    model_size = requested_model if requested_model in {"medium", "small"} else "medium"
    transcription_mode = request.headers.get("x-transcription-mode", "word").strip().lower()
    is_sentence_mode = transcription_mode == "sentence"
    requested_language = request.headers.get("x-transcription-language", "en").strip().lower()
    whisper_language = requested_language if requested_language in {"en", "is", "de", "fr"} else "en"
    logger.info("Whisper decoded audio: %.2f seconds; model=%s; mode=%s; language=%s", audio_samples.size / 16000, model_size, transcription_mode, whisper_language)
    expected_word = unquote(request.headers.get("x-expected-word", "").strip())
    try:
        transcript, raw_transcript = await asyncio.to_thread(
            transcribe_audio_samples,
            audio_samples,
            model_size,
            whisper_language,
            expected_word,
            is_sentence_mode,
        )
        logger.info("Whisper result (%s): raw=%r final=%r", "full sentence" if is_sentence_mode else "limited to 2 words", raw_transcript, transcript)
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Ошибка локального распознавания Whisper: {error}") from error

    expected_word = unquote(request.headers.get("x-expected-word", "").strip())
    if is_sentence_mode:
        return {
            "text": transcript,
            "expected": expected_word,
            "is_correct": None,
            "edit_distance": None,
            "engine": f"faster-whisper {model_size} (CPU INT8)",
        }

    expected_normalized = normalize_spoken_word(expected_word)
    recognized_tokens = [
        normalize_spoken_word(token)
        for token in re.findall(r"[^\W\d_]+(?:['’-][^\W\d_]+)*", transcript, flags=re.UNICODE)
    ]
    recognized_tokens = [token for token in recognized_tokens if token]

    # Short words must match exactly: a one-letter edit can turn them into
    # another valid word (for example, "cat" -> "car"). Keep fuzzy matching
    # only for longer targets, where transcription noise is less ambiguous.
    target_length = len(expected_normalized)
    max_edit_distance = (
        0 if target_length <= 5 else
        1 if target_length <= 8 else
        2 if target_length <= 12 else
        3
    )
    distances = [
        levenshtein_distance(expected_normalized, token)
        for token in recognized_tokens
    ] if expected_normalized else []
    best_distance = min(distances) if distances else None
    is_correct = best_distance is not None and best_distance <= max_edit_distance

    logger.info(
        "Word check: expected=%r recognized=%r distance=%r correct=%s",
        expected_word, transcript, best_distance, is_correct,
    )
    return {
        "text": transcript,
        "expected": expected_word,
        "is_correct": is_correct,
        "edit_distance": best_distance,
        "engine": f"faster-whisper {model_size} (CPU INT8)",
    }


@app.post("/api/youtube-subtitles")
async def youtube_subtitles(payload: SubtitleRequest):
    url = payload.url.strip()
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    if parsed.scheme not in ("http", "https") or host not in {
        "youtube.com", "www.youtube.com", "m.youtube.com",
        "music.youtube.com", "youtu.be"
    }:
        raise HTTPException(status_code=400, detail="Поддерживаются только ссылки YouTube.")

    with tempfile.TemporaryDirectory(prefix="ewt-youtube-subs-") as temp_dir:
        output = Path(temp_dir)
        command = [
            sys.executable, "-m", "yt_dlp",
            "--no-warnings", "--no-playlist", "--skip-download",
            "--js-runtimes", "node",
            "--remote-components", "ejs:github",
            "--write-subs", "--write-auto-subs",
            "--sub-langs", "en-US,en",
            "--sub-format", "vtt/best",
            "--output", str(output / "%(id)s.%(ext)s"),
            url,
        ]
        try:
            result = await asyncio.to_thread(subprocess.run, command, capture_output=True, text=True, timeout=120)
        except subprocess.TimeoutExpired as error:
            raise HTTPException(status_code=504, detail="YouTube слишком долго отвечает. Попробуй ещё раз.") from error

        subtitle_files = list(output.glob("*.vtt"))
        if result.returncode != 0 and not subtitle_files:
            details = (result.stderr or result.stdout or "").strip()
            message = "YouTube ограничил автоматический доступ к субтитрам." if "Sign in" in details or "bot" in details.lower() else "Не удалось получить субтитры. Возможно, они отключены или YouTube ограничил доступ."
            raise HTTPException(status_code=422, detail=message)
        if not subtitle_files:
            raise HTTPException(status_code=404, detail="У ролика нет доступных английских субтитров — ни авторских, ни автоматических.")

        subtitle_files.sort(key=lambda path: (0 if re.search(r"\.en(?:-[a-z]{2})?\.", path.name.lower()) else 1, 0 if "orig" in path.name.lower() else 1, path.name))
        cues = normalize_subtitle_cues(parse_vtt(subtitle_files[0]))
        if not cues:
            raise HTTPException(status_code=404, detail="YouTube вернул пустой файл субтитров.")
        start_seconds = parse_timestamp(payload.startTime)
        end_seconds = parse_timestamp(payload.endTime) if payload.endTime.strip() else None
        if end_seconds is not None and end_seconds <= start_seconds:
            raise HTTPException(status_code=400, detail="Время окончания должно быть позже времени начала.")
        if start_seconds > 0 or end_seconds is not None:
            cues = [cue for cue in cues if cue["start"] < (end_seconds if end_seconds is not None else float("inf")) and cue["end"] > start_seconds]
        if not cues:
            raise HTTPException(status_code=404, detail="В выбранном временном отрезке нет английских субтитров.")
        return {"text": " ".join(cue["text"] for cue in cues), "cues": cues}


@app.get("/health")
def health():
    return {
        "status": "ok",
        "whisper": "loaded" if _whisper_model is not None else "not_loaded",
        "model": _whisper_model_size or "medium (default)",
        "engine": f"faster-whisper {_whisper_model_size or 'medium (default)'} / CPU INT8",
    }


# Pixabay images are fetched only when a learner opens a card without a local image.
# The selected file and manifest are stored on this computer; repeat views are local.
PIXABAY_ROOT = Path(__file__).resolve().parent.parent
PIXABAY_IMAGE_DIR = PIXABAY_ROOT / "public" / "images" / "words"
PIXABAY_MANIFEST = PIXABAY_IMAGE_DIR / "manifest.json"
PIXABAY_QUERY_CACHE = PIXABAY_ROOT / ".cache" / "pixabay"
PIXABAY_CACHE_TTL = 24 * 60 * 60
_image_manifest_lock = threading.Lock()


def get_pixabay_api_key() -> str:
    key = os.environ.get("PIXABAY_API_KEY", "").strip()
    if key:
        return key
    env_file = PIXABAY_ROOT / ".env.local"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            match = re.match(r"^\s*PIXABAY_API_KEY\s*=\s*(.*?)\s*$", line)
            if match:
                return match.group(1).strip().strip('"').strip("'")
    return ""


def read_image_manifest() -> dict:
    try:
        data = json.loads(PIXABAY_MANIFEST.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


def write_image_manifest(manifest: dict) -> None:
    manifest_text = json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    temp_manifest = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=PIXABAY_IMAGE_DIR,
            prefix=".manifest-",
            suffix=".tmp",
            delete=False,
        ) as temp_file:
            temp_file.write(manifest_text)
            temp_manifest = Path(temp_file.name)
        temp_manifest.replace(PIXABAY_MANIFEST)
    except PermissionError:
        if temp_manifest:
            temp_manifest.unlink(missing_ok=True)
        PIXABAY_MANIFEST.write_text(manifest_text, encoding="utf-8")
    except OSError:
        if temp_manifest:
            temp_manifest.unlink(missing_ok=True)
        raise


def update_image_manifest_entry(key: str, entry: dict) -> None:
    """Merge one entry into the latest manifest without dropping concurrent updates."""
    with _image_manifest_lock:
        manifest = read_image_manifest()
        manifest[key] = entry
        write_image_manifest(manifest)



def safe_image_word(value: str) -> str:
    return re.sub(r"[^a-z0-9-]", "", value.lower().strip().replace(" ", "-"))[:60]


def pixabay_search(search_query: str, api_key: str, force_refresh: bool = False) -> dict:
    PIXABAY_QUERY_CACHE.mkdir(parents=True, exist_ok=True)
    query = re.sub(r"[^a-zA-Z0-9 ]", " ", search_query)
    query = re.sub(r"\s+", " ", query).strip()[:100]
    cache_key = re.sub(r"[^a-z0-9]+", "-", query.lower()).strip("-") or "empty-query"
    cache_file = PIXABAY_QUERY_CACHE / f"{cache_key}.json"
    if not force_refresh and cache_file.exists() and time.time() - cache_file.stat().st_mtime < PIXABAY_CACHE_TTL:
        try:
            return json.loads(cache_file.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            pass

    # Parameters and values follow Pixabay's documented API.
    params = urllib.parse.urlencode({
        "key": api_key,
        "q": query,
        "lang": "en",
        "image_type": "photo",
        "orientation": "all",
        "safesearch": "true",
        "order": "popular",
        "per_page": 5,
    })
    request = urllib.request.Request(
        f"https://pixabay.com/api/?{params}",
        headers={"User-Agent": "EnglishWordTrainer/1.0"},
    )
    # Retry once when Pixabay closes or drops a transient connection.
    # RemoteDisconnected is an http.client.HTTPException, not a URLError.
    for attempt in range(2):
        try:
            with urllib.request.urlopen(request, timeout=20) as response:
                payload = json.loads(response.read().decode("utf-8"))
            break
        except urllib.error.HTTPError as error:
            raise HTTPException(status_code=502, detail=f"Pixabay API вернул HTTP {error.code}.") from error
        except (urllib.error.URLError, http.client.HTTPException, ConnectionError, TimeoutError) as error:
            if attempt == 0:
                time.sleep(0.5)
                continue
            raise HTTPException(status_code=502, detail="Не удалось получить результаты Pixabay.") from error
        except json.JSONDecodeError as error:
            raise HTTPException(status_code=502, detail="Не удалось получить результаты Pixabay.") from error

    cache_file.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    return payload


PIXABAY_TAG_STOPWORDS = {
    "a", "an", "the", "and", "or", "but", "to", "of", "in", "on", "at",
    "by", "for", "from", "with", "without", "is", "are", "was", "were",
    "be", "been", "being", "it", "its", "this", "that", "these", "those",
    "i", "you", "he", "she", "we", "they", "my", "your", "his", "her",
    "our", "their", "me", "him", "them", "can", "could", "would", "should",
    "do", "does", "did", "have", "has", "had", "need", "want", "like",
}


def pixabay_token_forms(value: str) -> set[str]:
    token = re.sub(r"[^a-z]", "", value.lower())
    if len(token) < 3:
        return set()
    forms = {token}
    if token.endswith("ies") and len(token) > 4:
        forms.add(token[:-3] + "y")
    if token.endswith("ing") and len(token) > 5:
        forms.add(token[:-3])
        forms.add(token[:-3] + "e")
    if token.endswith("ed") and len(token) > 4:
        forms.add(token[:-2])
        forms.add(token[:-1])
    if token.endswith("es") and len(token) > 4:
        forms.add(token[:-2])
    elif token.endswith("s") and len(token) > 3:
        forms.add(token[:-1])
    return forms


def score_pixabay_hit(hit: dict, context: str) -> int:
    """Rank one of the five Pixabay results using its descriptive tags."""
    tag_text = str(hit.get("tags") or "").lower()
    tag_tokens = set(re.findall(r"[a-z]+", tag_text))
    tag_forms = set().union(*(pixabay_token_forms(token) for token in tag_tokens)) if tag_tokens else set()

    score = 0

    context_tokens = [
        token for token in re.findall(r"[a-z]+", context.lower())
        if token not in PIXABAY_TAG_STOPWORDS and len(token) >= 3
    ]
    context_forms = set().union(*(pixabay_token_forms(token) for token in context_tokens)) if context_tokens else set()
    score += 2 * len(context_forms.intersection(tag_forms))

    # Prefer results whose tags describe several parts of the intended scene.
    if len(context_forms.intersection(tag_forms)) >= 2:
        score += 2
    return score


class WordImageRequest(BaseModel):
    word: str = ""
    context: str
    legacyContext: str = ""
    legacyQueries: list[str] = Field(default_factory=list)
    allowLegacyMigration: bool = True
    imageKey: str = ""
    force: bool = False


@app.post("/api/word-image")
def get_or_download_word_image(payload: WordImageRequest):
    word = re.sub(r"\s+", " ", payload.word.strip())
    context = re.sub(r"\s+", " ", payload.context.strip())
    image_key = re.sub(r"[^a-zA-Z0-9_-]", "", payload.imageKey.strip())[:80]
    # A shared concept key lets every translated version of the same card
    # reuse one local image instead of issuing a new Pixabay request.
    search_query = re.sub(r"\s+", " ", f"{word} {context}".strip())[:100]
    if not search_query:
        raise HTTPException(status_code=400, detail="Не переданы слово и контекст для поиска изображения.")

    _, manifest_key, filename = build_image_cache_identity(image_key, search_query)

    PIXABAY_IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    manifest = read_image_manifest()
    existing = manifest.get(manifest_key)
    legacy_cache_hit = False
    if not existing and image_key:
        # Search every language-specific legacy query, not only the course
        # that happened to be opened first.
        legacy_context = re.sub(r"\s+", " ", payload.legacyContext.strip())
        legacy_queries = []
        if legacy_context:
            legacy_query = re.sub(r"\s+", " ", f"{word} {legacy_context}".strip())[:100]
            if legacy_query:
                legacy_queries.append(legacy_query)
        for candidate in payload.legacyQueries:
            candidate_query = re.sub(r"\s+", " ", str(candidate or "").strip())[:100]
            if candidate_query and candidate_query not in legacy_queries:
                legacy_queries.append(candidate_query)
        existing, legacy_cache_hit = find_legacy_image_entry(
            manifest,
            image_key,
            search_query,
            legacy_queries,
            allow_legacy=payload.allowLegacyMigration,
        )
    if (
        not payload.force
        and existing
        and existing.get("searchVersion") == 13
        and (existing.get("searchQuery") == search_query or legacy_cache_hit)
        and existing.get("src")
        and existing.get("provider") == "Pixabay"
    ):
        existing_file = PIXABAY_ROOT / "public" / existing["src"].lstrip("/")
        if existing_file.is_file():
            # Promote legacy query entries using the new canonical query so all
            # translated cards share one identity from this point onward.
            # The file is served from the local public directory, while provider
            # preserves the original Pixabay attribution.
            promoted_entry = {
                **existing,
                "searchQuery": search_query,
                "isLocal": True,
            } if legacy_cache_hit else {**existing, "isLocal": True}
            if image_key and (manifest_key not in manifest or not existing.get("isLocal")):
                update_image_manifest_entry(manifest_key, promoted_entry)
            return promoted_entry

    api_key = get_pixabay_api_key()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Не найден PIXABAY_API_KEY. Добавь ключ в .env.local в корне проекта и перезапусти приложение.",
        )

    data = pixabay_search(search_query, api_key, force_refresh=payload.force)
    hits = data.get("hits") or []
    if not hits:
        raise HTTPException(status_code=404, detail=f"Pixabay не нашёл фотографий по контексту «{search_query}».")

    scored_hits = [
        (score_pixabay_hit(hit, search_query), index, hit)
        for index, hit in enumerate(hits[:5])
    ]
    scored_hits.sort(key=lambda item: (-item[0], item[1]))
    best_score, _, selected = scored_hits[0]

    # Pixabay has already matched q; avoid rejecting all returned photos
    # because of an arbitrary local relevance threshold.
    logger.info(
        "Pixabay tag ranking (best score %s) for %r: %s",
        best_score,
        search_query,
        [(score, str(hit.get("tags") or "")) for score, _, hit in scored_hits],
    )
    image_url = selected.get("webformatURL")
    if not image_url:
        raise HTTPException(status_code=404, detail="Pixabay не вернул ссылку на изображение.")
    try:
        image_request = urllib.request.Request(image_url, headers={"User-Agent": "EnglishWordTrainer/1.0"})
        with urllib.request.urlopen(image_request, timeout=25) as response:
            image_bytes = response.read()
            content_type = response.headers.get("Content-Type", "")
    except (urllib.error.URLError, TimeoutError) as error:
        raise HTTPException(status_code=502, detail="Не удалось скачать изображение с Pixabay.") from error

    if not content_type.startswith("image/") or len(image_bytes) < 1500:
        raise HTTPException(status_code=502, detail="Pixabay вернул некорректный файл изображения.")

    image_path = PIXABAY_IMAGE_DIR / filename
    image_path.write_bytes(image_bytes)
    entry = {
        "src": f"/images/words/{filename}",
        "provider": "Pixabay",
        "isLocal": True,
        "title": str(selected.get("tags") or search_query),
        "source": str(selected.get("pageURL") or "https://pixabay.com/"),
        "creator": str(selected.get("user") or ""),
        "license": "Pixabay Content License",
        "tags": str(selected.get("tags") or ""),
        "imageId": selected.get("id"),
        "searchVersion": 13,
        "searchQuery": search_query,
    }
    update_image_manifest_entry(manifest_key, entry)
    logger.info("Saved Pixabay image for query %r to %s", search_query, image_path)
    return entry
