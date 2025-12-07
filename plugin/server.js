// plugin/server.js
import amqp from "amqplib";

const RABBITMQ_URL =
  process.env.RABBITMQ_URL || "amqp://student:student@rabbit:5672";
const QUEUE_NAME = process.env.RABBITMQ_QUEUE || "counter_events";
const CONFIG_QUEUE_NAME =
  process.env.RABBITMQ_CONFIG_QUEUE || "algo_updates"; // ⭐ คิวใหม่สำหรับ config
const ALGO = process.env.ALGO_VERSION || "P1";

async function connectRabbitWithRetry() {
  const RETRY_DELAY_MS = 5000;
  while (true) {
    try {
      const conn = await amqp.connect(RABBITMQ_URL);
      const ch = await conn.createChannel();

      await ch.assertQueue(QUEUE_NAME, { durable: true });
      await ch.assertQueue(CONFIG_QUEUE_NAME, { durable: true }); // ⭐ คิว config

      return { conn, ch };
    } catch (err) {
      console.error("RabbitMQ connection failed:", err.message);
      console.log(`Retrying in ${RETRY_DELAY_MS / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

async function start() {
  console.log(`🔌 Plugin starting, algorithm = ${ALGO}`);

  const { conn, ch } = await connectRabbitWithRetry();

  // ⭐ ส่ง ALGO_VERSION_UPDATE ไปคิว config โดยเฉพาะ (backend ฟังคนเดียว)
  await ch.sendToQueue(
    CONFIG_QUEUE_NAME,
    Buffer.from(
      JSON.stringify({
        type: "ALGO_VERSION_UPDATE",
        value: ALGO,
      })
    )
  );

  console.log(`📡 Sent ALGO_VERSION_UPDATE (${ALGO}) to backend`);

  console.log("🧩 Plugin is now consuming messages...");

  ch.consume(
    QUEUE_NAME,
    async (msg) => {
      if (!msg) return;

      try {
        const payload = JSON.parse(msg.content.toString());

        // ตรงนี้ไม่ต้องเช็ก type แล้ว เพราะ ALGO_VERSION_UPDATE ไปอยู่อีกคิวหนึ่ง
        const baseValue = payload.value ?? 0;
        let message;

        if (ALGO === "P2") {
          const boosted = baseValue + 3;
          message = `[P2] ${payload.eventType} -> ${boosted} (base ${baseValue} + 3)`;
        } else {
          message = `[P1] ${payload.eventType} -> ${baseValue}`;
        }

        console.log("📨 Plugin handled:", message);
        ch.ack(msg);
      } catch (err) {
        console.error("plugin error:", err);
        ch.nack(msg, false, false);
      }
    },
    { noAck: false }
  );
}

start().catch((err) => {
  console.error("Fatal plugin error:", err);
  process.exit(1);
});
