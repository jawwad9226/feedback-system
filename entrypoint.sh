#!/bin/bash
set -e

echo "Starting entrypoint: initialize database if needed"

# Ensure datadir and runtime dir exist and are owned by mysql
mkdir -p /var/lib/mysql /run/mysqld
chown -R mysql:mysql /var/lib/mysql /run/mysqld || true

# Initialize DB files if needed
if [ ! -d /var/lib/mysql/mysql ]; then
  echo "Initializing MariaDB data directory..."
  if command -v mariadb-install-db >/dev/null 2>&1; then
    echo "Using mariadb-install-db"
    mariadb-install-db --datadir=/var/lib/mysql --user=mysql || true
  elif command -v mysql_install_db >/dev/null 2>&1; then
    echo "Using mysql_install_db"
    mysql_install_db --datadir=/var/lib/mysql --user=mysql || true
  else
    echo "Falling back to mysqld --initialize-insecure"
    mysqld --initialize-insecure --user=mysql --datadir=/var/lib/mysql || true
  fi
fi

# Start a temporary mysqld in background to apply init SQL
echo "Starting temporary mysqld to apply initialization scripts"
# Start mariadbd/mysqld in background
if command -v mariadbd >/dev/null 2>&1; then
  mariadbd --datadir=/var/lib/mysql --user=mysql &
  MYSQLD_PID=$!
else
  mysqld --datadir=/var/lib/mysql --user=mysql &
  MYSQLD_PID=$!
fi

# Wait for mysqld to accept connections
for i in $(seq 1 60); do
  if mysqladmin ping --silent; then
    echo "MariaDB is up"
    break
  fi
  echo "Waiting for MariaDB... ($i)"
  sleep 1
done

# Apply init SQL if the DB is empty
# Apply init SQL if the DB is empty (idempotent)
DB_EXISTS=$(mysql -uroot -e "SHOW DATABASES LIKE 'feedback_system';" | grep feedback_system || true)
if [ -z "$DB_EXISTS" ]; then
  echo "Applying database initialization from /database/init.sql"
  mysql -uroot < /database/init.sql || true
else
  echo "Database feedback_system already exists — skipping init.sql"
fi

# Ensure application DB user exists and has privileges (idempotent)
APP_DB_PASS=${MYSQL_PASSWORD:-SecurePassword123!}
echo "Ensuring application DB user 'feedback_user' exists with provided password"
mysql -uroot <<SQL || true
CREATE USER IF NOT EXISTS 'feedback_user'@'localhost' IDENTIFIED BY '${APP_DB_PASS}';
CREATE USER IF NOT EXISTS 'feedback_user'@'%' IDENTIFIED BY '${APP_DB_PASS}';
GRANT ALL PRIVILEGES ON feedback_system.* TO 'feedback_user'@'localhost';
GRANT ALL PRIVILEGES ON feedback_system.* TO 'feedback_user'@'%';
FLUSH PRIVILEGES;
SQL

# Ensure seeded admin exists with a bcrypt-hashed password.
ADMIN_EMAIL=${ADMIN_EMAIL:-admin@college.com}
ADMIN_PASS=${ADMIN_PASS:-admin123}
echo "Ensuring seeded admin (${ADMIN_EMAIL}) exists"
# Generate bcrypt hash using Node (uses backend's bcrypt module)
ADMIN_HASH=$(node -e "const b=require('/app/backend/node_modules/bcrypt'); console.log(b.hashSync(process.env.ADMIN_PASS||'${ADMIN_PASS}', 10));") || ADMIN_HASH=""
if [ -z "$ADMIN_HASH" ]; then
  echo "Failed to generate admin bcrypt hash; skipping admin creation"
else
  # Upsert admin row with the generated hash (creates or updates password)
  echo "Upserting admin ${ADMIN_EMAIL} with provided password"
  mysql -uroot feedback_system <<SQL || true
INSERT INTO admins (id,name,email,password)
VALUES (NULL,'System Administrator','${ADMIN_EMAIL}','${ADMIN_HASH}')
ON DUPLICATE KEY UPDATE password=VALUES(password), name=VALUES(name);
SQL
fi

# Stop temporary mysqld (supervisord will start services later)
echo "Stopping temporary mysqld (pid=${MYSQLD_PID})"
mysqladmin -uroot shutdown || kill ${MYSQLD_PID} || true
sleep 1

echo "Starting supervisord to run services"
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf
