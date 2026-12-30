#!/bin/sh
set -eu
cd /var/www/server
mkdir -p database storage/app/backups storage/framework/cache storage/framework/sessions storage/framework/views storage/logs
if [ ! -f database/database.sqlite ] && [ "${DB_CONNECTION:-sqlite}" = "sqlite" ]; then
  touch database/database.sqlite
fi
php artisan migrate --force
php-fpm -D
nginx -g 'daemon off;'
