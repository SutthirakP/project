# Project

Counter app (Next.js + Node/Express + Prisma + PostgreSQL) + Nginx + Docker

## Dev
```bash
# backend
cd backend && npm i && cp .env.example .env && cd ..

# frontend
cd frontend && npm i && cp .env.example .env.local && cd ..

# prisma
cd backend && npx prisma generate && npx prisma migrate dev --name init && cd ..

# run
docker compose up -d --build

Frontend: http://localhost
API: http://localhost/api/counter
DB: PostgreSQL in Docker (service: db)