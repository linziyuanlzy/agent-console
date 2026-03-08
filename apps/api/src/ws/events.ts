export type WsEvent =
  | { type: "heartbeat"; time: string }
  | { type: "agent.status"; payload: unknown }
  | { type: "service.status"; payload: unknown }
  | { type: "docker.status"; payload: unknown };

export function eventHeartbeat(): WsEvent {
  return { type: "heartbeat", time: new Date().toISOString() };
}
