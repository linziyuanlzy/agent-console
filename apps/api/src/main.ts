import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { config } from "./config.js";
import { registerRoutes } from "./routes.js";
import { buildPeriodicPayloads } from "./ws/publisher.js";
import { asAppError } from "./common/errors.js";

const app = Fastify({ logger: { transport: { target: "pino-pretty" } } });

await app.register(cors, {
  origin: true,
  credentials: true,
});

await app.register(websocket);

app.setErrorHandler((error, request, reply) => {
  const err = asAppError(error);
  request.log.error({ err, path: request.url }, "request_failed");
  reply.code(err.statusCode).send({
    ok: false,
    error: {
      code: err.code,
      message: err.message,
    },
  });
});

app.get("/ws/status", { websocket: true }, (connection) => {
  const timer = setInterval(async () => {
    try {
      const events = await buildPeriodicPayloads();
      for (const event of events) {
        connection.send(JSON.stringify(event));
      }
    } catch {
      connection.send(JSON.stringify({ type: "heartbeat", time: new Date().toISOString() }));
    }
  }, 5000);

  connection.on("close", () => clearInterval(timer));
});

await registerRoutes(app);

app.listen({ host: config.HOST, port: config.PORT })
  .then((address) => {
    app.log.info(`OpenClaw Agents Console API listening on ${address}`);
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
