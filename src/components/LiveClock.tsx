"use client";

import { useEffect, useState } from "react";

const DAYS = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];

const pad = (n: number) => n.toString().padStart(2, "0");

export function LiveClock({ size = "lg" }: { size?: "lg" | "md" }) {
  // Bắt đầu rỗng để khớp server/client, rồi chạy mỗi giây
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hh = now ? pad(now.getHours()) : "--";
  const mm = now ? pad(now.getMinutes()) : "--";
  const ss = now ? pad(now.getSeconds()) : "--";
  const date = now
    ? `${DAYS[now.getDay()]}, ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`
    : " ";

  const lg = size === "lg";
  const big = lg ? "text-8xl sm:text-9xl" : "text-6xl sm:text-7xl";
  const colon = lg ? "text-7xl sm:text-8xl" : "text-5xl sm:text-6xl";
  const sec = lg ? "text-5xl sm:text-6xl" : "text-3xl sm:text-4xl";
  const dateCls = lg ? "mt-5 text-base sm:text-lg" : "mt-3 text-sm sm:text-base";

  return (
    <div className="text-center" suppressHydrationWarning>
      <div className="flex items-baseline justify-center font-semibold tabular-nums leading-none tracking-tight">
        <span className={`text-fg ${big}`}>{hh}</span>
        <span className={`mx-1.5 text-fg-faint ${colon}`}>:</span>
        <span className={`text-fg ${big}`}>{mm}</span>
        <span className={`ml-2.5 w-[2ch] text-accent ${sec}`}>{ss}</span>
      </div>
      <p className={`capitalize text-fg-muted ${dateCls}`}>{date}</p>
    </div>
  );
}
