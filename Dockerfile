FROM node:24-alpine AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM php:8.3-fpm-alpine AS app
RUN apk add --no-cache nginx curl sqlite-libs icu-libs libzip \
    && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS icu-dev libzip-dev sqlite-dev \
    && docker-php-ext-install pdo_sqlite pdo_mysql bcmath intl zip \
    && apk del .build-deps

WORKDIR /var/www/server
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY server/composer.json server/composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-scripts
COPY server ./
RUN composer dump-autoload --optimize \
    && mkdir -p storage/app/backups storage/framework/{cache,sessions,views} storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache database

COPY --from=frontend /app/dist /var/www/frontend
COPY docker/nginx.conf /etc/nginx/http.d/default.conf
COPY docker/start-app.sh /usr/local/bin/start-app.sh
RUN chmod +x /usr/local/bin/start-app.sh

EXPOSE 80
CMD ["/usr/local/bin/start-app.sh"]
