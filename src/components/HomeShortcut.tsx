"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

function isEditable(target: EventTarget | null) {
  return target instanceof HTMLElement && (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

export function HomeShortcut() {
  const router = useRouter();

  useEffect(() => {
    let spaceDown = false;
    let cancelled = false;

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditable(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.key === " " && !event.repeat) {
        event.preventDefault();
        spaceDown = true;
        cancelled = false;
      }
      // Giữ nguyên phím khóa Space + Esc: không điều hướng nếu Esc được bấm.
      if (event.key === "Escape" && spaceDown) cancelled = true;
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== " " || !spaceDown) return;
      event.preventDefault();
      const shouldOpen = !cancelled;
      spaceDown = false;
      cancelled = false;
      if (shouldOpen) router.push("/notes");
    };

    const clear = () => {
      spaceDown = false;
      cancelled = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
    };
  }, [router]);

  return (
    <p className="mt-8 text-xs tracking-wide text-fg-faint/70">
      Nhấn <kbd className="mx-1 rounded-md border border-edge bg-surface/60 px-2 py-1 font-sans text-[11px] text-fg-muted shadow-sm">Space</kbd> để vào
    </p>
  );
}
