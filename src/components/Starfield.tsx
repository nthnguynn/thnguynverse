"use client";

import { useEffect, useState } from "react";

type Star = {
  top: string;
  left: string;
  size: number;
  twinkle: number;
  delay: number;
  opacity: number;
  drift: number; // thời lượng trôi (s)
  dx: number; // độ dịch ngang (px)
  dy: number; // độ dịch dọc (px)
};

export function Starfield({ count = 48 }: { count?: number }) {
  const [stars, setStars] = useState<Star[]>([]);

  // Tạo sao phía client để tránh lệch SSR
  useEffect(() => {
    const next: Star[] = Array.from({ length: count }, () => ({
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      size: Math.random() * 2 + 1, // 1–3px
      twinkle: Math.random() * 3 + 2, // 2–5s
      delay: Math.random() * 4,
      opacity: Math.random() * 0.5 + 0.3,
      drift: Math.random() * 14 + 16, // 16–30s (trôi chậm)
      dx: (Math.random() - 0.5) * 24, // -12..12px
      dy: (Math.random() - 0.5) * 24,
    }));
    setStars(next);
  }, [count]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {stars.map((s, i) => (
        // Lớp ngoài: trôi nhẹ qua lại
        <span
          key={i}
          className="absolute block"
          style={{
            top: s.top,
            left: s.left,
            // @ts-expect-error biến CSS tùy biến cho keyframe drift
            "--dx": `${s.dx}px`,
            "--dy": `${s.dy}px`,
            animation: `drift ${s.drift}s ease-in-out ${s.delay}s infinite alternate`,
          }}
        >
          {/* Lõi: lấp lánh */}
          <span
            className="block rounded-full bg-white"
            style={{
              width: s.size,
              height: s.size,
              opacity: s.opacity,
              animation: `twinkle ${s.twinkle}s ease-in-out ${s.delay}s infinite`,
            }}
          />
        </span>
      ))}
    </div>
  );
}
