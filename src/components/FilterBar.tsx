"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { IconSearch } from "./icons";

export function FilterBar({ q, tag }: { q?: string; tag?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = useState(q ?? "");

  useEffect(() => setSearch(q ?? ""), [q]);

  function navigate(next: Record<string, string | undefined>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    const s = sp.toString();
    router.push(s ? `/notes?${s}` : "/notes");
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigate({ q: search.trim() || undefined });
        }}
      >
        <div className="relative">
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm ghi chú, công việc…"
            className="w-full rounded-full border border-edge bg-surface py-2 pl-10 pr-4 text-sm text-fg outline-none transition focus:border-accent"
          />
        </div>
      </form>

      {tag && (
        <div className="flex items-center gap-2 text-sm text-fg-muted">
          <span>Lọc theo thẻ:</span>
          <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-accent-soft">
            #{tag}
          </span>
          <button
            onClick={() => navigate({ tag: undefined })}
            className="text-fg-faint hover:text-fg-muted"
          >
            ✕ bỏ lọc
          </button>
        </div>
      )}
    </div>
  );
}
