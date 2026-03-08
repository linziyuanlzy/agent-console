import { z } from "zod";

const ConfigSchema = z.object({
  PORT: z.coerce.number().default(8787),
  HOST: z.string().default("0.0.0.0"),
  JWT_TOKEN: z.string().default("dev-token-change-me"),
  LAN_ALLOWLIST: z.string().default("127.0.0.1,::1,192.168.,10.,172.16."),
  WORKSPACE_ROOT: z.string().default(process.cwd()),
  CLI_STATS_KEY: z.string().default("dev-stats-key-change-me"),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export const config: AppConfig = ConfigSchema.parse(process.env);

export const allowlistPrefixes = config.LAN_ALLOWLIST.split(",").map((s) => s.trim()).filter(Boolean);
