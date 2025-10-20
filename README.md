# Feedback System - Dockerized

This repository contains a simple student feedback system with a Node.js backend, static frontend served by nginx, and a MySQL database. This README explains how to run the entire stack using Docker Compose.

Prerequisites

Quick start

1. Copy the example env file:

   cp .env.example .env

2. Build and start the services:

   docker compose up --build -d

3. Confirm services are up:

   docker compose ps

The frontend will be available at http://localhost and the backend API at http://localhost:5000 (or proxied through nginx at /api).

Notes

Troubleshooting


  docker compose logs backend --follow


  docker compose down -v
  docker compose up --build

Single-image demo (Dockerfile.single)

If you prefer a single Docker image that contains MariaDB, the backend and the frontend (useful for sharing a demo), you can build and run it with:

```bash
# Build single image
docker build -f Dockerfile.single -t feedback-single:latest .

# Run (ports: 80 frontend, 5000 backend)
docker run --name feedback-single -d -p 80:80 -p 5000:5000 feedback-single:latest
```

Smoke test script

This repo includes a small smoke test that exercises the health endpoint, frontend root, admin login and a protected API call:

```bash
./scripts/smoke-test.sh
```

Demo credentials

- Admin: admin@college.com / admin123
- Student: alice@student.com / student123

Notes

- The single image embeds MariaDB for demo purposes and declares `/var/lib/mysql` as a volume. For persistent data across container restarts, mount a Docker volume to that path.
- For reproducible builds, consider committing `package-lock.json`.
- This image is for demo/testing only — for production prefer a multi-container setup (one container per service).

