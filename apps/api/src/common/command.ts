import { execFile } from "node:child_process";

export interface CommandResult {
  stdout: string;
  stderr: string;
  code: number;
}

interface RunCommandOptions {
  timeoutMs?: number;
  env?: Record<string, string | undefined>;
  cwd?: string;
}

export function runCommand(command: string, args: string[] = [], options: number | RunCommandOptions = 15000): Promise<CommandResult> {
  const opts: RunCommandOptions = typeof options === "number" ? { timeoutMs: options } : options;
  const timeoutMs = opts.timeoutMs ?? 15000;

  return new Promise((resolve) => {
    execFile(command, args, { timeout: timeoutMs, cwd: opts.cwd, env: { ...process.env, ...(opts.env || {}) } }, (error, stdout, stderr) => {
      const code = (error as NodeJS.ErrnoException & { code?: number })?.code;
      resolve({
        stdout: String(stdout ?? "").trim(),
        stderr: String(stderr ?? "").trim(),
        code: typeof code === "number" ? code : 0,
      });
    });
  });
}
