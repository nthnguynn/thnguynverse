import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LockShortcut } from "@/components/LockShortcut";
import { LiveClock } from "@/components/LiveClock";
import { Starfield } from "@/components/Starfield";
import { HomeShortcut } from "@/components/HomeShortcut";
import {
  IconAll,
  IconCalendar,
  IconGraduation,
  IconNote,
  IconTask,
  IconWallet,
} from "@/components/icons";

type Tile = {
  href: string;
  label: string;
  Icon: (p: { className?: string }) => React.ReactElement;
};

const LINKS: Tile[] = [
  { href: "/notes", label: "Tất cả", Icon: IconAll },
  { href: "/notes?type=NOTE", label: "Ghi chú", Icon: IconNote },
  { href: "/notes?type=TASK", label: "Công việc", Icon: IconTask },
  { href: "/calendar", label: "Lịch", Icon: IconCalendar },
  { href: "/monii", label: "Monii", Icon: IconWallet },
  { href: "/elearning", label: "E-learning", Icon: IconGraduation },
];

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6">
      <Starfield count={40} />
      <LockShortcut />
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      {/* Nội dung chính — tĩnh lặng, không lộ gì */}
      <div className="relative z-10 flex flex-col items-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon.png"
          alt="thnguynverse"
          className="h-24 w-24 animate-[floaty_6s_ease-in-out_infinite] drop-shadow-[0_8px_24px_rgba(124,92,255,0.25)] sm:h-28 sm:w-28"
        />
        <h1 className="mt-5 font-brand text-5xl leading-[1.3] sm:text-6xl">
          <span className="text-accent">thnguyn</span>
          <span className="text-pink-500">verse</span>
        </h1>

        <div className="mt-10">
          <LiveClock size="md" />
        </div>
        <HomeShortcut />
      </div>

      {/* Điều hướng kín đáo — mờ, rê vào mới rõ */}
      <nav className="absolute bottom-8 z-10 flex items-center gap-2 opacity-30 transition hover:opacity-100">
        {LINKS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            title={t.label}
            aria-label={t.label}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-edge bg-surface/60 text-fg-faint transition hover:border-edge-strong hover:text-accent-soft"
          >
            <t.Icon className="h-[18px] w-[18px]" />
          </Link>
        ))}
      </nav>
    </main>
  );
}
