import { runCommand } from "../common/command.js";

export class QmdAdapter {
  async getStatus() {
    const cmd = await runCommand("qmd", ["status"]);
    return {
      service: "qmd-mcp",
      status: cmd.code === 0 ? "running" : "stopped",
      raw: cmd.stdout || cmd.stderr,
      updatedAt: new Date().toISOString(),
    };
  }

  async query(text: string) {
    const cmd = await runCommand("qmd", ["query", text, "-n", "3"]);
    return {
      query: text,
      raw: cmd.stdout || cmd.stderr,
      code: cmd.code,
    };
  }
}
