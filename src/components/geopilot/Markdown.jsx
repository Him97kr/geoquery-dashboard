// Tiny, safe markdown renderer for model output. Builds React elements only —
// never uses innerHTML — and only allows http(s) links.
import React from "react";

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\s][^*]*\*)/g;

export function safeUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function inline(text, keyPrefix) {
  return text.split(INLINE).filter(Boolean).map((tok, i) => {
    const key = `${keyPrefix}-${i}`;
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) return <strong key={key}>{tok.slice(2, -2)}</strong>;
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2)
      return <code key={key} className="font-mono text-xs px-1 rounded bg-surface">{tok.slice(1, -1)}</code>;
    const link = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const href = safeUrl(link[2]);
      return href ? (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="text-teal underline">{link[1]}</a>
      ) : (
        <span key={key}>{link[1]}</span>
      );
    }
    if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) return <em key={key}>{tok.slice(1, -1)}</em>;
    return tok;
  });
}

export default function Markdown({ text }) {
  const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let list = null; // {ordered, items}
  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    out.push(
      <Tag key={`l${out.length}`} className={`${list.ordered ? "list-decimal" : "list-disc"} pl-5 space-y-0.5`}>
        {list.items.map((it, i) => <li key={i}>{inline(it, `li${out.length}-${i}`)}</li>)}
      </Tag>
    );
    list = null;
  };
  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const num = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (bullet || num) {
      const ordered = !!num && !bullet;
      if (!list || list.ordered !== ordered) { flush(); list = { ordered, items: [] }; }
      list.items.push((bullet || num)[1]);
      return;
    }
    flush();
    if (!line.trim()) return;
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      out.push(<p key={`h${idx}`} className="font-display font-bold text-ink mt-2">{inline(h[2], `h${idx}`)}</p>);
    } else if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) {
      out.push(<hr key={`r${idx}`} className="border-border/60 my-2" />);
    } else {
      out.push(<p key={`p${idx}`}>{inline(line, `p${idx}`)}</p>);
    }
  });
  flush();
  return <div className="space-y-1.5 break-words">{out}</div>;
}
