# English Word Trainer

React-приложение для изучения английских слов и аудирования.

## Запуск на Windows

1. Установи Node.js 22 и Python 3.12.
2. Установи FFmpeg и проверь, что команда `ffmpeg -version` работает в новом терминале.
3. Дважды нажми `START_APP.bat`.
4. При первом запуске BAT-файл установит Python-зависимости в текущую установку Python (отдельное виртуальное окружение не создаётся). Затем откроются два окна: локальный Whisper API и Vite.
5. Открой `http://localhost:5173/`.

Оба окна терминала должны оставаться открытыми, пока пользуешься приложением.

## Изображения для A2

При первом открытии карточки без локальной картинки приложение ищет одно изображение на Pixabay и сохраняет его в `public/images/words`. При следующих открытиях используется локальный файл, без повторного запроса к Pixabay. Массовой загрузки при запуске больше нет.

Создай в корне проекта файл `.env.local` и добавь в него:

```env
PIXABAY_API_KEY=твой_ключ_pixabay
```

Ключ читается только локальным Python API и не передаётся браузеру. Файл `.env.local` исключён из Git. После добавления ключа перезапусти `START_APP.bat`.

## Локальное распознавание речи

Режим «Аудирование» записывает звук в браузере и отправляет его на локальный адрес `/api/transcribe`. Vite проксирует запрос в Python API на `127.0.0.1:8001`, где работает `faster-whisper medium` с CPU INT8.

- Распознавание выполняется на этом компьютере.
- OpenAI API key не нужен.
- Аудио не отправляется во внешний сервис.
- FFmpeg преобразует запись браузера в WAV 16 kHz mono; Python передаёт массив напрямую в faster-whisper, обходя несовместимость декодера PyAV.
- При первом запуске модель может скачаться из Hugging Face (размер зависит от выбранной модели); последующие запуски используют кэш.
- Для проверки API: `http://127.0.0.1:8001/health`.

Зависимости Python находятся в `backend/requirements.txt`, код API — в `backend/main.py`.

## Требования

- Node.js 18+ (рекомендуется 22).
- Python 3.12.
- FFmpeg в PATH.
- Интернет нужен для установки зависимостей и первоначальной загрузки модели.

## Данные

Учебные предложения и прогресс хранятся в `localStorage` текущего браузера. Они не синхронизируются между устройствами. Админка не защищена паролем.

## Сборка React-приложения

```bash
npm install
npm run build
```

## Technical architecture

The editable system overview is available in [Draw.io](./docs/diagrams/system-architecture.drawio). Open it with [diagrams.net](https://app.diagrams.net/).

## Technical documentation

The full technical documentation and test plan are available in [docs/README.md](./docs/README.md).

Start here:
- [System architecture](./docs/ARCHITECTURE.md)
- [Frontend and Backend](./docs/FRONTEND_BACKEND.md)
- [API reference](./docs/API.md)
- [Test Plan](./docs/TEST_PLAN.md)
- [Editable system diagram](./docs/diagrams/system-architecture.drawio)

Open Draw.io diagrams with [diagrams.net](https://app.diagrams.net/).
