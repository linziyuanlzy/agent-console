import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import type { AuditRecord } from "../types.js";

const memoryRecords: AuditRecord[] = [];
const auditDir = path.resolve(config.WORKSPACE_ROOT, ".agent-console");
const auditFile = path.join(auditDir, "audit.ndjson");

async function appendToFile(item: AuditRecord) {
  await fs.mkdir(auditDir, { recursive: true });
  await fs.appendFile(auditFile, JSON.stringify(item) + "\n", "utf8");
}

export async function addAudit(record: Omit<AuditRecord, "id" | "createdAt">) {
  const item: AuditRecord = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    ...record,
  };
  memoryRecords.unshift(item);
  await appendToFile(item).catch(() => {});
  return item;
}

export async function listAudit(limit = 100) {
  const fileItems = await fs
    .readFile(auditFile, "utf8")
    .then((raw) =>
      raw
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line) as AuditRecord)
        .reverse()
    )
    .catch(() => [] as AuditRecord[]);

  const merged = [...memoryRecords, ...fileItems].reduce((acc: AuditRecord[], cur) => {
    if (!acc.find((x) => x.id === cur.id)) acc.push(cur);
    return acc;
  }, []);

  return merged.slice(0, limit);
}
