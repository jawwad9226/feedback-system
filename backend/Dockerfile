FROM node:18-alpine

# Create app directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production --silent

# Install mysql client for health checks/wait script
RUN apk add --no-cache mariadb-client bash netcat-openbsd

# Copy app source
COPY . .

# Make wait script executable
RUN chmod +x ./wait-for-db.sh || true

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD wget -qS --spider http://localhost:5000/api/health || exit 1

# Start server after DB is reachable
ENTRYPOINT ["/bin/sh", "-c", "./wait-for-db.sh && node server.js"]
