import type { FastifyReply, FastifyRequest } from "fastify";
import { allowlistPrefixes, config } from "../config.js";

function ipAllowed(ipRaw: string | undefined): boolean {
  const ip = (ipRaw || "").replace("::ffff:", "");
  return allowlistPrefixes.some((prefix) => ip.startsWith(prefix));
}

export async function authGuard(request: FastifyRequest, reply: FastifyReply) {
  const ip = request.ip;
  if (!ipAllowed(ip)) {
    return reply.code(403).send({ error: "ip_not_allowed", ip });
  }

  const auth = request.headers.authorization;
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : "";
  if (token !== config.JWT_TOKEN) {
    return reply.code(401).send({ error: "unauthorized" });
  }
}
