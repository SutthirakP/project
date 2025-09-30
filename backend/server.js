import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json());

// Root
app.get("/", (_req, res) => {
  res.send("API is running. Try GET /counter or POST /counter/increment");
});

// GET /counter -> อ่านค่า (ถ้าไม่มีจะสร้าง)
app.get("/counter", async (_req, res, next) => {
  try {
    let counter = await prisma.counter.findUnique({ where: { name: "main" } });
    if (!counter) {
      counter = await prisma.counter.create({ data: { name: "main", value: 0 } });
    }
    res.json(counter);
  } catch (err) {
    next(err);
  }
});

// POST /counter/increment -> เพิ่มค่า 1 (ถ้าไม่มีให้สร้าง)
app.post("/counter/increment", async (_req, res, next) => {
  try {
    const counter = await prisma.counter.upsert({
      where: { name: "main" },
      update: { value: { increment: 1 } },
      create: { name: "main", value: 1 },
    });
    res.json(counter);
  } catch (err) {
    next(err);
  }
});

app.post("/counter/reset", async (_req, res, next) => {
  try {
    const counter = await prisma.counter.upsert({
      where: { name: "main" },
      update: { value: 0 },
      create: { name: "main", value: 0 },
    });
    res.json(counter);
  } catch (e) { next(e); }
});


// health check
app.get("/healthz", async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// error handler กลาง
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal Server Error" });
});

// start
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

// ปิด Prisma ให้เรียบร้อยเวลาโปรเซสถูก kill
const shutdown = async () => {
  await prisma.$disconnect();
  server.close(() => process.exit(0));
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
