FROM node:22-alpine AS base
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .
# generate Prisma Client ตอน build
RUN npx prisma generate

EXPOSE 3001
CMD ["node","server.js"]
