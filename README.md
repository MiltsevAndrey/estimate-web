# Сметная · веб-клиент

ЛР4. Интерфейс для расчёта, сохранения и редактирования смет.

```sh
docker run --rm -p 127.0.0.1:8080:8080 -v estimate-data:/data ghcr.io/miltsevandrey/estimate-api:latest
```

Откройте [сайт](https://miltsevandrey.github.io/estimate-web/), введите `127.0.0.1:8080` и нажмите «Подключить».

Локально на Node.js 24 — `npm ci`, `npm run build`, `npm start`. Проверки — `npm test` и `npm run check`.
