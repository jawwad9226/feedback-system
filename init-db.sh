#!/bin/bash
set -e

MYSQL_DATADIR=/var/lib/mysql

echo "Checking MariaDB data directory..."
if [ ! -d "$MYSQL_DATADIR/mysql" ]; then
  echo "Initializing MariaDB data directory"
  mysqld --initialize-insecure --user=mysql --datadir=$MYSQL_DATADIR
fi

echo "Starting temporary mysqld to apply init SQL"
mysqld_safe --datadir=$MYSQL_DATADIR &
MYSQL_PID=$!

echo "Waiting for mysqld to accept connections..."
until mysql -uroot -e 'select 1' >/dev/null 2>&1; do
  sleep 1
done

echo "Applying database/init.sql if present"
if [ -f /opt/app/database/init.sql ]; then
  mysql -uroot < /opt/app/database/init.sql || true
fi

echo "Shutting down temporary mysqld"
mysqladmin -uroot shutdown || true
wait $MYSQL_PID || true

echo "Init script finished"
