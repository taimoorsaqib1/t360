"use client";

import React from "react";
import { Button } from "@/components/core/Button";
import type { FaqItem } from "@/lib/db";

/* Editable list of FAQ question/answer pairs. Pairs can be reordered and
   removed; the parent turns these into FAQPage JSON-LD on save. */

interface Props {
  items: FaqItem[];
  onChange: (items: FaqItem[]) => void;
}

export function FaqEditor({ items, onChange }: Props) {
  const set = (i: number, patch: Partial<FaqItem>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const add = () => onChange([...items, { question: "", answer: "" }]);
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {items.length === 0 && (
        <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-muted)", margin: 0 }}>
          No FAQs yet. Add question and answer pairs to generate FAQ rich results on Google.
        </p>
      )}

      {items.map((it, i) => (
        <div
          key={i}
          style={{
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-md)",
            padding: 16,
            background: "var(--gray-50)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--text-muted)" }}>
              Q{i + 1}
            </span>
            <div style={{ display: "flex", gap: 4 }}>
              <Mini label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><i className="fa-solid fa-arrow-up" /></Mini>
              <Mini label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}><i className="fa-solid fa-arrow-down" /></Mini>
              <Mini label="Remove" onClick={() => remove(i)} danger><i className="fa-solid fa-trash" /></Mini>
            </div>
          </div>
          <input
            value={it.question}
            onChange={(e) => set(i, { question: e.target.value })}
            placeholder="Question"
            style={inputStyle}
          />
          <textarea
            value={it.answer}
            onChange={(e) => set(i, { answer: e.target.value })}
            placeholder="Answer"
            rows={3}
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </div>
      ))}

      <div>
        <Button variant="secondary" size="sm" type="button" onClick={add} iconLeft={<i className="fa-solid fa-plus" />}>
          Add question
        </Button>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  fontFamily: "var(--font-body)",
  fontSize: 15,
  color: "var(--gray-900)",
  padding: "10px 13px",
  borderRadius: "var(--radius-sm)",
  border: "1.5px solid var(--border-default)",
  outline: "none",
  background: "#fff",
  width: "100%",
};

function Mini({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={{
        width: 28,
        height: 28,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 12,
        color: disabled ? "var(--border-default)" : danger ? "var(--error)" : "var(--gray-700)",
        background: "#fff",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-sm)",
        cursor: disabled ? "default" : "pointer",
      }}
    >
      {children}
    </button>
  );
}
