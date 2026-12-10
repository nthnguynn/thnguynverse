"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { LockShortcut } from "./LockShortcut";
import { logout } from "@/app/actions/auth";
import { IconAll, IconCalendar, IconGraduation, IconNote, IconTask, IconWallet } from "./icons";

const NAV = [
  { key: "ALL", label: "Tất cả", Icon: IconAll },
  { key: "NOTE", label: "Note", Icon: IconNote },
  { key: "TASK", label: "Task", Icon: IconTask },
] as const;

export type Counts = Record<"ALL" | "NOTE" | "TASK", number>;

export function Nav({ counts }: { counts: Counts }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const onMonii = pathname === "/monii";
  const onCalendar = pathname === "/calendar";
  const onElearning = pathname === "/elearning";
  const active = onMonii
    ? "MONII"
    : onElearning
      ? "ELEARNING"
      : onCalendar
        ? "CALENDAR"
        : params.get("type") ?? "ALL";

  function hrefFor(key: string) {
    const sp = new URLSearchParams(params.toString());
    sp.delete("tag");
    sp.delete("folder");
    if (key === "ALL") sp.delete("type");
    else sp.set("type", key);
    const s = sp.toString();
    return s ? `/notes?${s}` : "/notes";
  }

  const brand = (
    <Link href="/" className="font-brand text-[28px] leading-none">
      <span className="text-accent">thnguyn</span>
      <span className="text-pink-500">verse</span>
    </Link>
  );

  const navList = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-0.5">
      {NAV.map((n) => {
        const isActive = active === n.key;
        return (
          <Link
            key={n.key}
            href={hrefFor(n.key)}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition ${
              isActive
                ? "bg-accent/10 font-medium text-accent-soft"
                : "text-fg-muted hover:bg-surface-2 hover:text-fg"
            }`}
          >
            <n.Icon
              className={`h-5 w-5 ${isActive ? "text-accent-soft" : "text-fg-faint"}`}
            />
            <span className="flex-1">{n.label}</span>
            <span className="text-xs tabular-nums text-fg-faint">
              {counts[n.key]}
            </span>
          </Link>
        );
      })}

      <Link
        href="/calendar"
        onClick={onNavigate}
        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition ${
          onCalendar
            ? "bg-accent/10 font-medium text-accent-soft"
            : "text-fg-muted hover:bg-surface-2 hover:text-fg"
        }`}
      >
        <IconCalendar
          className={`h-5 w-5 ${onCalendar ? "text-accent-soft" : "text-fg-faint"}`}
        />
        <span className="flex-1">Lịch</span>
      </Link>

      {/* App ngoài — dùng song song */}
      <div className="my-2 border-t border-edge" />
      <Link
        href="/monii"
        onClick={onNavigate}
        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition ${
          onMonii
            ? "bg-accent/10 font-medium text-accent-soft"
            : "text-fg-muted hover:bg-surface-2 hover:text-fg"
        }`}
      >
        <IconWallet
          className={`h-5 w-5 ${onMonii ? "text-accent-soft" : "text-fg-faint"}`}
        />
        <span className="flex-1">Monii</span>
      </Link>
      <Link
        href="/elearning"
        onClick={onNavigate}
        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition ${
          onElearning
            ? "bg-accent/10 font-medium text-accent-soft"
            : "text-fg-muted hover:bg-surface-2 hover:text-fg"
        }`}
      >
        <IconGraduation
          className={`h-5 w-5 ${onElearning ? "text-accent-soft" : "text-fg-faint"}`}
        />
        <span className="flex-1">E-learning</span>
      </Link>
    </nav>
  );

  const logoutForm = (
    <form action={logout} className="flex-1">
      <button
        title="Khóa lại (giữ Space + Esc)"
        className="w-full rounded-lg border border-edge px-3 py-1.5 text-sm text-fg-muted transition hover:border-edge-strong hover:text-fg"
      >
        Khóa lại
      </button>
    </form>
  );

  return (
    <>
      <LockShortcut />

      {/* === Sidebar máy tính === */}
      <aside className="fixed left-0 top-0 z-30 hidden h-screen w-60 flex-col border-r border-edge bg-surface/50 p-4 backdrop-blur lg:flex">
        <div className="mb-6 pt-2 text-center">{brand}</div>
        <div className="flex-1 overflow-y-auto">{navList()}</div>
        <div className="flex items-center gap-2 pt-4">
          <ThemeToggle />
          {logoutForm}
        </div>
      </aside>

      {/* === Thanh trên cùng (điện thoại) === */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-edge bg-app/80 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setOpen(true)}
            aria-label="Mở menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge text-lg text-fg-muted transition hover:text-fg"
          >
            ☰
          </button>
          {brand}
        </div>
        <ThemeToggle />
      </header>

      {/* === Menu trượt (điện thoại) === */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col border-r border-edge bg-surface p-4 shadow-2xl">
            <div className="mb-6 flex items-center justify-between px-2 pt-1">
              {brand}
              <button
                onClick={() => setOpen(false)}
                aria-label="Đóng menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-fg-muted transition hover:text-fg"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {navList(() => setOpen(false))}
            </div>
            <div className="flex pt-4">{logoutForm}</div>
          </aside>
        </div>
      )}
    </>
  );
}
