# NullShop

Клиент магазина на Vue 3, JavaScript, Vite, Tailwind CSS, Axios, Pinia.

## Локальный запуск

Запустите FastAPI и PostgreSQL по инструкции из [README бэкенда](../README.md). Vite пересылает запросы `/api` и изображения `/media` на `http://127.0.0.1:8000`.

Из корня репозитория выполните команды с Node.js 22.12+ и npm.

```sh
cd frontend
npm install
npm run dev
```

Откройте http://localhost:5173. По умолчанию клиент использует `/api`. При необходимости скопируйте `.env.example` в `.env.local` и задайте `VITE_API_BASE_URL` перед запуском или сборкой.

## Сборка

```sh
npm run build
npm run preview
```

Для публикации разместите содержимое `dist/` на веб-сервере. Настройте проксирование `/api/` на корень FastAPI, `/media/` на его каталог медиа и возврат `index.html` для маршрутов SPA.

