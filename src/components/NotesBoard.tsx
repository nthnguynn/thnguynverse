"use client";

import { useCallback, useRef, useState } from "react";
import { Responsive, WidthProvider, type Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { ItemCard, type ItemWithRel } from "./ItemCard";
import type { FolderDTO } from "@/lib/types";
import { updateLayout } from "@/app/actions/items";

const ResponsiveGrid = WidthProvider(Responsive);

const COLS = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
const BREAKPOINTS = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };

const ROW = 8; // rowHeight nhỏ để auto-height mượt
const MARGIN = 14;
const DEF_W = 3;
const DEF_H = 10;

// Đổi chiều cao thực (px) sang số hàng lưới
const pxToRows = (px: number) =>
  Math.max(4, Math.ceil((px + MARGIN) / (ROW + MARGIN)));

export function NotesBoard({
  items,
  folders,
}: {
  items: ItemWithRel[];
  folders: FolderDTO[];
}) {
  const bp = useRef<string>("lg");
  const heights = useRef<Record<string, number>>({});
  const observers = useRef<Map<string, ResizeObserver>>(new Map());
  const [, force] = useState(0);

  // Đo chiều cao tự nhiên của từng thẻ để set chiều cao ô lưới cho khít
  const registerCard = useCallback(
    (id: string) => (el: HTMLDivElement | null) => {
      const map = observers.current;
      const old = map.get(id);
      if (old) {
        old.disconnect();
        map.delete(id);
      }
      if (!el) return;
      const ro = new ResizeObserver(() => {
        const h = el.offsetHeight;
        if (h && heights.current[id] !== h) {
          heights.current[id] = h;
          force((n) => n + 1);
        }
      });
      ro.observe(el);
      map.set(id, ro);
    },
    [],
  );

  // Dựng layout breakpoint lg: chiều cao theo nội dung, vị trí theo lưu/tự dồn
  let cx = 0;
  let cy = 0;
  const layout: Layout[] = items.map((it) => {
    const hPx = heights.current[it.id];
    const h = hPx ? pxToRows(hPx) : it.placed ? it.gridH : DEF_H;
    const w = it.placed ? it.gridW : DEF_W;
    if (it.placed) {
      return { i: it.id, x: it.gridX, y: it.gridY, w, h, minW: 2 };
    }
    if (cx + w > COLS.lg) {
      cx = 0;
      cy += h;
    }
    const l: Layout = { i: it.id, x: cx, y: cy, w, h, minW: 2 };
    cx += w;
    return l;
  });

  function persist(current: Layout[]) {
    if (bp.current !== "lg") return;
    updateLayout(
      current.map((l) => ({ id: l.i, x: l.x, y: l.y, w: l.w, h: l.h })),
    );
  }

  return (
    <ResponsiveGrid
      className="w-full"
      layouts={{ lg: layout }}
      breakpoints={BREAKPOINTS}
      cols={COLS}
      rowHeight={ROW}
      margin={[MARGIN, MARGIN]}
      containerPadding={[0, 0]}
      draggableHandle=".drag-handle"
      resizeHandles={["e"]}
      compactType="vertical"
      onBreakpointChange={(b) => {
        bp.current = b;
      }}
      onDragStop={persist}
      onResizeStop={persist}
    >
      {items.map((it) => (
        <div key={it.id}>
          {/* Lớp trong đo chiều cao thật (RGL không ép size lớp này) */}
          <div ref={registerCard(it.id)}>
            <ItemCard item={it} folders={folders} />
          </div>
        </div>
      ))}
    </ResponsiveGrid>
  );
}
