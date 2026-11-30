# Как подключить оценки IMDb

В v25 оценка IMDb появляется в карточке фильма или сериала рядом со ссылкой IMDb. Каталог, топы и персональные оценки используют свои текущие источники. Для подключения достаточно настроить один серверный URL. Миграция Supabase для этого не нужна.

## 1. Получите доступ к IMDb Ratings

Получите доступ к IMDb API через AWS Data Exchange с условиями, разрешающими показывать оценки посетителям сайта. Сохраните **Data Set ID**, **Revision ID**, **Asset ID** и **API Key** из подписки. Бесплатное скачивание набора данных IMDb предназначено для ограниченного личного использования.

- [Как получить доступ к IMDb API](https://data.imdb.com/documentation/api-documentation/getting-access/)
- [Условия использования данных IMDb](https://help.imdb.com/article/imdb/general-information/can-i-use-imdb-data-in-my-software/G5JTRESSHJBBHTGX)

## 2. Разверните обработчик

Если у вас уже есть сервер оценок, он должен принимать HTTPS-запрос `GET /imdb?id=tt0120338` и возвращать JSON вида `{"rating":7.9}`, где `7.9` — пример формата ответа. При отсутствии оценки можно вернуть 404.

Для AWS в архиве есть готовый `imdb_lambda.py`.

1. Создайте функцию AWS Lambda с Python. Загрузите `imdb_lambda.py` в корень функции и укажите обработчик `imdb_lambda.lambda_handler`.
2. В настройках функции задайте `IMDB_DATA_SET_ID`, `IMDB_REVISION_ID`, `IMDB_ASSET_ID` и `IMDB_API_KEY`. Оставьте ключи в настройках Lambda. Функция использует роль AWS для запроса `dataexchange:SendApiAsset`. Дайте этой роли доступ к активу из подписки. Регион Data Exchange по умолчанию `us-east-1`, его можно задать через `IMDB_AWS_REGION`.
3. В API Gateway создайте **HTTP API**, добавьте маршрут **GET /imdb**, подключите эту Lambda с форматом события **2.0**. В CORS укажите адрес сайта как origin, например `https://имя.github.io` без пути репозитория. Для публичного URL настройте лимит запросов на маршрут.
4. Откройте адрес обработчика с `?id=tt0120338` и проверьте, что он возвращает число в поле `rating`.

- [Пример запроса IMDb Ratings](https://data.imdb.com/documentation/api-documentation/calling-the-api/)
- [CORS в API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html)
- [Ограничение запросов](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-throttling.html)

## 3. Укажите URL на сайте

В начале `test.html` и `index.html` найдите строку:

```html
<meta name="imdb-rating-endpoint" content="">
```

Вставьте адрес обработчика в `content`. Браузер сам подставит `id` фильма.

```html
<meta name="imdb-rating-endpoint" content="https://ВАШ-API.execute-api.us-east-1.amazonaws.com/imdb">
```

Обновите страницу и откройте карточку фильма со ссылкой IMDb. Если поле пустое, сервер недоступен или IMDb не вернул оценку, карточка продолжит открываться с оценкой TMDB.
