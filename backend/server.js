// backend/server.js
import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import amqp from "amqplib";

const app = express();
const prisma = new PrismaClient();

const PORT = process.env.PORT || 3001;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

// ⭐ Dynamic ALGO_VERSION (อัปเดต runtime)
let CURRENT_ALGO = process.env.ALGO_VERSION || "P1";
console.log("🔥 Backend initial ALGO =", CURRENT_ALGO);

// ===== RabbitMQ settings =====
const RABBITMQ_URL =
  process.env.RABBITMQ_URL || "amqp://student:student@rabbit:5672";
const QUEUE_NAME = process.env.RABBITMQ_QUEUE || "counter_events";
const CONFIG_QUEUE_NAME =
  process.env.RABBITMQ_CONFIG_QUEUE || "algo_updates"; // คิวสำหรับ ALGO_VERSION_UPDATE

let amqpConn = null;
let amqpChannel = null;

// ===== Init RabbitMQ (retry loop) =====
async function initRabbitWithRetry() {
  const RETRY_DELAY = 5000;

  while (true) {
    try {
      console.log("🐰 Connecting RabbitMQ...");

      amqpConn = await amqp.connect(RABBITMQ_URL);
      amqpChannel = await amqpConn.createChannel();

      await amqpChannel.assertQueue(QUEUE_NAME, { durable: true });
      await amqpChannel.assertQueue(CONFIG_QUEUE_NAME, { durable: true });

      console.log(
        `✅ RabbitMQ connected, queues "${QUEUE_NAME}", "${CONFIG_QUEUE_NAME}"`
      );

      // ⭐ Consumer main queue → ตอนนี้ไม่เขียน DB แล้ว ใช้แค่เผื่ออนาคต / debug
      amqpChannel.consume(
        QUEUE_NAME,
        async (msg) => {
          if (!msg) return;
          try {
            const payload = JSON.parse(msg.content.toString());
            console.log("📥 Backend saw queue event:", payload.eventType);
            amqpChannel.ack(msg);
          } catch (err) {
            console.error("Main queue consumer error:", err);
            amqpChannel.nack(msg, false, false);
          }
        },
        { noAck: false }
      );

      // ⭐ Consumer config queue → อัปเดต ALGO
      amqpChannel.consume(
        CONFIG_QUEUE_NAME,
        async (msg) => {
          if (!msg) return;
          try {
            const payload = JSON.parse(msg.content.toString());

            if (payload.type === "ALGO_VERSION_UPDATE") {
              CURRENT_ALGO = payload.value;
              console.log("🔄 Backend updated ALGO →", CURRENT_ALGO);
            }

            amqpChannel.ack(msg);
          } catch (err) {
            console.error("Config consumer error:", err);
            amqpChannel.nack(msg, false, false);
          }
        },
        { noAck: false }
      );

      console.log("📡 Backend is consuming main + config queues…");
      break;
    } catch (err) {
      console.error("❌ RabbitMQ failed:", err.message);
      console.log("⏳ retrying in 5s…");
      await new Promise((res) => setTimeout(res, RETRY_DELAY));
    }
  }
}

function publishEvent(eventType, value) {
  if (!amqpChannel) {
    console.log("⚠️ RabbitMQ not ready, skip:", eventType, value);
    return;
  }

  amqpChannel.sendToQueue(
    QUEUE_NAME,
    Buffer.from(JSON.stringify({ eventType, value })),
    { persistent: true }
  );
}

// ===== Middleware =====
app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json());

// ===== GET Counter =====
app.get("/counter", async (_req, res, next) => {
  try {
    let counter = await prisma.counter.findUnique({ where: { name: "main" } });

    if (!counter) {
      counter = await prisma.counter.create({
        data: { name: "main", value: 0 },
      });
    }

    res.json(counter);
  } catch (err) {
    next(err);
  }
});

// ===== Increment with dynamic ALGO =====
app.post("/counter/increment", async (req, res, next) => {
  try {
    let amount = Number(req.query.amount || 1);

    const ALGO = CURRENT_ALGO;
    if (ALGO === "P2") {
      amount = 3;
    }

    const isCritical = amount >= 5;

    const counter = await prisma.counter.upsert({
      where: { name: "main" },
      update: { value: { increment: amount } },
      create: { name: "main", value: amount },
    });

    const label = isCritical
      ? `[${ALGO}] CriticalHit (+${amount})`
      : `[${ALGO}] Increase (+${amount})`;

    // ⭐ เขียน History ตรงนี้เลยแบบ synchronous
    const historyRow = await prisma.history.create({
      data: { eventType: label, value: counter.value },
    });

    // ส่งไป queue สำหรับ plugin
    publishEvent(label, counter.value);

    res.json({
      ...counter,
      lastIncrement: amount,
      algoMode: ALGO,
      label,
      historyId: historyRow.id,
    });
  } catch (err) {
    next(err);
  }
});

// ===== Combo event =====
app.post("/counter/combo", async (req, res, next) => {
  try {
    const combo = Number(req.query.combo || 1);
    publishEvent("ComboHit", combo);
    res.json({ ok: true, combo });
  } catch (err) {
    next(err);
  }
});

// ===== Decrement =====
app.post("/counter/decrement", async (_req, res, next) => {
  try {
    const counter = await prisma.counter.upsert({
      where: { name: "main" },
      update: { value: { decrement: 1 } },
      create: { name: "main", value: -1 },
    });

    const label = "Decrease (-1)";

    // ⭐ เขียน History
    const historyRow = await prisma.history.create({
      data: { eventType: label, value: counter.value },
    });

    publishEvent(label, counter.value);

    res.json({ ...counter, label, historyId: historyRow.id });
  } catch (err) {
    next(err);
  }
});

// ===== Reset =====
app.post("/counter/reset", async (_req, res, next) => {
  try {
    const counter = await prisma.counter.upsert({
      where: { name: "main" },
      update: { value: 0 },
      create: { name: "main", value: 0 },
    });

    const label = "Reset";

    // ⭐ เขียน History
    const historyRow = await prisma.history.create({
      data: { eventType: label, value: counter.value },
    });

    publishEvent(label, counter.value);

    res.json({ ...counter, label, historyId: historyRow.id });
  } catch (err) {
    next(err);
  }
});

// ===== History =====
app.get("/history", async (_req, res, next) => {
  try {
    const history = await prisma.history.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json(history);
  } catch (err) {
    next(err);
  }
});

// ===== Global Error Handler =====
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal Server Error" });
});

// ===== Start Server =====
(async () => {
  initRabbitWithRetry();

  const server = app.listen(PORT, () => {
    console.log(`🚀 Backend running at http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    await prisma.$disconnect();
    if (amqpChannel) await amqpChannel.close();
    if (amqpConn) await amqpConn.close();
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
})();
