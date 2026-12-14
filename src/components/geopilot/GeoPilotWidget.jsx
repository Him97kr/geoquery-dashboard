// Floating GeoPilot chat — streams answers from the GeoPilot agent.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { GEOPILOT_URL, pingGeoPilot, streamChat } from "../../api/geopilot";
import { selectSelectedCountry } from "../../features/countries/countriesSlice";
import { selectAllFilters } from "../../features/filters/filtersSlice";
import Markdown from "./Markdown";

const MODES = [
  { id: "auto", label: "Auto" },
  { id: "trip", label: "Trip" },
  { id: "health", label: "Health" },
  { id: "data", label: "Data" },
];

function suggestionsFor(pathname, country) {
  if (pathname.startsWith("/country/") && country?.name) {
    return [
      `Give me a health snapshot of ${country.name}`,
      `Plan a 5-day trip to ${country.name}`,
      `Any recent WHO outbreak news for ${country.name}?`,
    ];
  }
  if (pathname.startsWith("/outbreaks")) return ["Which countries have the most WHO outbreak alerts?", "What could be driving the latest outbreaks?"];
  if (pathname.startsWith("/rankings")) return ["Top 5 countries by COVID cases?", "Compare India and Brazil"];
  return ["Plan a 7-day trip to Japan", "Which countries have active outbreaks?", "Compare India and China"];
}

export default function GeoPilotWidget() {
  const { pathname } = useLocation();
  const country = useSelector(selectSelectedCountry);
  const filters = useSelector(selectAllFilters);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("auto");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const sessionRef = useRef(null);
  const abortRef = useRef(null);
  const endRef = useRef(null);
  const pinged = useRef(false);

  useEffect(() => {
    if (open && !pinged.current) { pinged.current = true; pingGeoPilot(); }
  }, [open]);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: "end" }); }, [messages, status]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const buildContext = useCallback(() => {
    const ctx = { page: pathname };
    if (pathname.startsWith("/country/") && country?.name) ctx.selected_country = country.name;
    const f = filters || {};
    const active = {};
    ["region", "minPop", "maxPop", "sortBy", "rankLimit"].forEach((k) => { if (f[k] !== undefined && f[k] !== "" && f[k] !== null) active[k] = f[k]; });
    if (Object.keys(active).length) ctx.filters = active;
    return ctx;
  }, [pathname, country, filters]);

  const patchLast = (fn) => setMessages((m) => m.map((x, i) => (i === m.length - 1 ? fn(x) : x)));

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    setStatus("Thinking…");
    setMessages((m) => [...m, { role: "user", text: message }, { role: "assistant", text: "", tools: [] }]);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const slow = setTimeout(() => setStatus("Waking up the server (free tier — can take ~30s)…"), 6000);
    try {
      await streamChat({
        message, mode, sessionId: sessionRef.current, context: buildContext(), signal: ctrl.signal,
        onEvent: (ev) => {
          clearTimeout(slow);
          if (ev.type === "session") sessionRef.current = ev.session_id;
          else if (ev.type === "status") setStatus(ev.label || "Working…");
          else if (ev.type === "delta") { setStatus(""); patchLast((x) => ({ ...x, text: x.text + ev.text })); }
          else if (ev.type === "final") patchLast((x) => ({ ...x, text: x.text || ev.text || "" }));
          else if (ev.type === "error") patchLast((x) => ({ ...x, error: ev.message || "Something went wrong." }));
        },
      });
    } catch (e) {
      if (e.name === "AbortError") patchLast((x) => ({ ...x, stopped: true }));
      else patchLast((x) => ({ ...x, error: e.message || "Could not reach GeoPilot." }));
    } finally {
      clearTimeout(slow);
      setBusy(false);
      setStatus("");
      abortRef.current = null;
    }
  };

  const reset = () => { abortRef.current?.abort(); sessionRef.current = null; setMessages([]); setStatus(""); };

  if (!GEOPILOT_URL) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          aria-label="Open GeoPilot assistant"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-50 btn-primary shadow-lg"
        >
          ✦ Ask GeoPilot
        </button>
      )}
      {open && (
        <section
          role="dialog"
          aria-label="GeoPilot assistant"
          className="fixed z-50 bottom-0 right-0 sm:bottom-5 sm:right-5 w-full sm:w-[400px] h-[80vh] sm:h-[600px] max-h-screen flex flex-col card backdrop-blur-glass"
        >
          <header className="flex items-center justify-between px-4 py-3 border-b border-border/60">
            <span className="heading text-base">GeoPilot</span>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost !px-2 !py-1" onClick={reset} disabled={!messages.length}>New chat</button>
              <button type="button" className="btn-ghost !px-2 !py-1" aria-label="Close GeoPilot" onClick={() => setOpen(false)}>✕</button>
            </div>
          </header>
          <div className="flex gap-1 px-4 py-2" role="radiogroup" aria-label="Mode">
            {MODES.map((m) => (
              <button
                key={m.id} type="button" role="radio" aria-checked={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`badge ${mode === m.id ? "text-teal border-teal/60" : "text-muted"}`}
              >{m.label}</button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 text-sm text-ink" aria-live="polite">
            {!messages.length && (
              <div className="space-y-2">
                <p className="text-muted">Ask about trips, world health, or GeoQuery data.</p>
                {suggestionsFor(pathname, country).map((s) => (
                  <button key={s} type="button" className="btn-ghost block w-full text-left !text-xs" onClick={() => send(s)}>{s}</button>
                ))}
              </div>
            )}
            {messages.map((m, i) =>
              m.role === "user" ? (
                <div class="flex justify-end text-teal">
                  <div key={i} className="rounded-lg px-3 py-2 bg-surface">{m.text}</div>
                </div>
              ) : (
                <div class="flex justify-start">
                  <div key={i}>
                    {m.text && <Markdown text={m.text} />}
                    {m.stopped && <p className="text-xs text-muted">Stopped.</p>}
                    {m.error && <p role="alert" className="text-xs text-red-400">{m.error}</p>}
                  </div>
                </div>
              )
            )}
            {busy && status && <p className="text-xs text-muted font-mono">{status}</p>}
            <div ref={endRef} />
          </div>
          <p className="px-4 text-[10px] text-muted">AI-generated; not medical advice. Verify important information.</p>
          <form
            className="flex gap-2 p-3"
            onSubmit={(e) => { e.preventDefault(); send(); }}
          >
            <input
              value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000}
              placeholder="Ask GeoPilot…" aria-label="Message"
              className="flex-1 rounded-lg px-3 py-2 text-sm bg-surface border border-border/60 text-ink"
            />
            {busy ? (
              <button type="button" className="btn-ghost" onClick={() => abortRef.current?.abort()}>Stop</button>
            ) : (
              <button type="submit" className="btn-primary" disabled={!input.trim()}>Send</button>
            )}
          </form>
        </section>
      )}
    </>
  );
}
