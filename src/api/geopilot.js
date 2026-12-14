// src/api/geopilot.js — client for the GeoPilot agent (FastAPI, SSE streaming).
export const GEOPILOT_URL = (import.meta.env.VITE_GEOPILOT_URL || "").replace(/\/+$/, "");

/** Parse as many complete SSE events as possible from `buffer`. */
export function parseSSE(buffer) {
  const normalized = buffer.replace(/\r\n/g, "\n");
  const parts = normalized.split("\n\n");
  const rest = parts.pop(); // incomplete tail
  const events = [];
  for (const block of parts) {
    let name = "message";
    const data = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) name = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
    }
    if (!data.length) continue;
    try {
      const payload = JSON.parse(data.join("\n"));
      events.push({ ...payload, type: payload.type || name });
    } catch {
      /* ignore malformed event */
    }
  }
  return { events, rest };
}

/** Fire-and-forget ping so a sleeping Render instance starts waking up. */
export function pingGeoPilot() {
  if (!GEOPILOT_URL) return;
  fetch(`${GEOPILOT_URL}/health`).catch(() => {});
}

/**
 * Stream a chat turn. Calls onEvent for each SSE event.
 * Resolves when the stream ends; rejects on network/HTTP errors (AbortError included).
 */
export async function streamChat({ message, mode = "auto", sessionId, context, signal, onEvent }) {
  if (!GEOPILOT_URL) throw new Error("GeoPilot is not configured (VITE_GEOPILOT_URL).");
  const res = await fetch(`${GEOPILOT_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, mode, session_id: sessionId || undefined, context }),
    signal,
  });
  if (!res.ok) {
    const err = new Error(res.status === 429 ? "Too many requests — wait a moment and try again." : `GeoPilot error (HTTP ${res.status}).`);
    err.status = res.status;
    throw err;
  }
  if (!res.body) throw new Error("Streaming is not supported by this browser.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const { events, rest } = parseSSE(buffer);
    buffer = rest;
    events.forEach(onEvent);
  }
  const { events } = parseSSE(buffer + "\n\n");
  events.forEach(onEvent);
}
