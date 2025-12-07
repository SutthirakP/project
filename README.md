# Clicker Counter

A feature-rich clicker counter application built with Next.js, Express, Prisma, PostgreSQL, RabbitMQ, Docker, and Nginx.  
This project includes real-time event processing, plugin-based algorithms (P1/P2), combo effects, history logging, and interactive UI animations.

---

## Features

1. Responsive Click Counter with animated UI  
2. Critical Hit system (+5 with 15% chance)  
3. Combo system with dynamic progress bar and max combo tracking  
4. History drawer with color‑coded events  
5. Auto‑click mode  
6. Celebration animation every 50 clicks  
7. Plugin modes (P1 = normal, P2 = +3 boost) using RabbitMQ  
8. Backend writes history immediately to PostgreSQL  

---

## System Architecture

Frontend (Next.js)  
→ Backend (Express + Prisma)  
→ RabbitMQ (counter_events / algo_updates)  
→ Plugin (P1/P2)  
→ PostgreSQL History

---

## Development Setup

1. Clone
   git clone https://github.com/<your-repo>
   cd project

2. Backend
   cd backend
   npm install
   cp .env.example .env

3. Frontend
   cd frontend
   npm install
   cp .env.example .env.local

4. Prisma
   cd backend
   npx prisma generate
   npx prisma migrate dev --name init

5. Run system
   docker compose up -d --build

---

## Check PostgreSQL (via Docker)

Find DB container:
   docker ps

Enter container:
   docker exec -it project-db-1 psql -U postgres -d projectdb

View Counter:
   SELECT * FROM "Counter";

View History:
   SELECT * FROM "History" ORDER BY "createdAt" DESC;

---

## Useful Docker Commands

Logs:
   docker compose logs -f backend
   docker compose logs -f plugin
   docker compose logs -f rabbit

Restart:
   docker compose restart backend

Stop all + delete volumes:
   docker compose down -v

---

## Versions

Node.js 20+  
Next.js 14  
Express 4.x  
Prisma 6.x  
PostgreSQL 17  
RabbitMQ 3.13  
Docker latest  
Nginx latest  
Plugin Modes: P1 / P2  
