import { AgentAdapter } from "../adapters/agent.adapter.js";
import { ServiceAdapter } from "../adapters/service.adapter.js";
import { DockerAdapter } from "../adapters/docker.adapter.js";
import { eventHeartbeat } from "./events.js";

const agentAdapter = new AgentAdapter();
const serviceAdapter = new ServiceAdapter();
const dockerAdapter = new DockerAdapter();

export async function buildPeriodicPayloads() {
  const [agents, services, docker] = await Promise.all([
    agentAdapter.listAgents(),
    serviceAdapter.listServices(),
    dockerAdapter.listContainers(),
  ]);

  return [
    eventHeartbeat(),
    { type: "agent.status", payload: agents },
    { type: "service.status", payload: services },
    { type: "docker.status", payload: docker },
  ];
}
