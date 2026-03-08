interface ConfirmRecord {
  token: string;
  action: string;
  target: string;
  expiresAt: number;
}

const records = new Map<string, ConfirmRecord>();

export function issueConfirmToken(action: string, target: string, ttlMs = 120000) {
  const token = crypto.randomUUID();
  const rec: ConfirmRecord = {
    token,
    action,
    target,
    expiresAt: Date.now() + ttlMs,
  };
  records.set(token, rec);
  return rec;
}

export function verifyConfirmToken(token: string, action: string, target: string) {
  const rec = records.get(token);
  if (!rec) return false;
  if (Date.now() > rec.expiresAt) {
    records.delete(token);
    return false;
  }
  const ok = rec.action === action && rec.target === target;
  if (ok) records.delete(token);
  return ok;
}
