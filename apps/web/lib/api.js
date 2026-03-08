const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ||
  (typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:8787`
    : "http://127.0.0.1:8787");

const TOKEN = process.env.NEXT_PUBLIC_API_TOKEN || "test-token";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    throw new Error(data?.error?.message || `API ${path} ${res.status}`);
  }
  return data;
}

export async function getJson(path) {
  return request(path, { method: "GET" });
}

export async function postJson(path, body) {
  return request(path, { method: "POST", body: JSON.stringify(body || {}) });
}

export async function putJson(path, body) {
  return request(path, { method: "PUT", body: JSON.stringify(body || {}) });
}
