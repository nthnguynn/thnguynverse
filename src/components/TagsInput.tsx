"use client";

import { useState, type KeyboardEvent } from "react";

export function TagsInput({
  value,
  onChange,
  bare,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  bare?: boolean;
}) {
  const [input, setInput] = useState("");

  function commit(raw: string) {
    const t = raw.trim().replace(/,/g, "");
    if (t && !value.includes(t)) onChange([...value, t]);
    setInput("");
  }
  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit(input);
    } else if (e.key === "Backspace" && !input && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div
      className={
        bare
          ? "flex flex-wrap items-center gap-1.5"
          : "flex flex-wrap items-center gap-1.5 rounded-lg border border-edge bg-surface-2 px-2.5 py-2"
      }
    >
      <span className="text-xs text-fg-faint">#</span>
      {value.map((t) => (
        <span
          key={t}
          className="flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent-soft"
        >
          {t}
          <button
            type="button"
            onClick={() => onChange(value.filter((x) => x !== t))}
            className="text-accent-soft/70 hover:text-accent-soft"
          >
            ✕
          </button>
        </span>
      ))}
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={onKey}
        onBlur={() => input && commit(input)}
        placeholder={value.length ? "" : "Thêm thẻ rồi Enter…"}
        className="min-w-[8rem] flex-1 bg-transparent text-sm text-fg outline-none"
      />
    </div>
  );
}
