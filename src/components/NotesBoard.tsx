"use client";

import { useMemo, useRef } from "react";
import { Responsive, WidthProvider, type Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { ItemCard, type ItemWithRel } from "./ItemCard";
import type { FolderDTO } from "@/lib/types";
import { updateLayout } from "@/app/actions/items";

const ResponsiveGrid = WidthProvider(Responsive);

const COLS = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
const BREAKPOINTS = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };

// Kích thước mặc định cho note chưa từng được xếp chỗ
const DEF_W = 3;
const DEF_H = 6;

export function NotesBoard({
  items,
  folders,
}: {
  items: ItemWithRel[];
  folders: FolderDTO[];
}) {
  const bp = useRef<string>("lg");

  // Dựng layout breakpoint lg: đã xếp -> dùng toạ độ lưu; chưa -> tự dồn hàng
  const layout = useMemo<Layout[]>(() => {
    let cx = 0;
    let cy = 0;
    return items.map((it) => {
      if (it.placed) {
        return {
          i: it.id,
          x: it.gridX,
          y: it.gridY,
          w: it.gridW,
          h: it.gridH,
          minW: 2,
          minH: 3,
        };
      }
      if (cx + DEF_W > COLS.lg) {
        cx = 0;
        cy += DEF_H;
      }
      const l: Layout = {
        i: it.id,
        x: cx,
        y: cy,
        w: DEF_W,
        h: DEF_H,
        minW: 2,
        minH: 3,
      };
      cx += DEF_W;
      return l;
    });
  }, [items]);

  function persist(current: Layout[]) {
    // Chỉ lưu toạ độ khi đang ở breakpoint lg (toạ độ chuẩn trên máy tính)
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
      rowHeight={28}
      margin={[14, 14]}
      containerPadding={[0, 0]}
      draggableHandle=".drag-handle"
      compactType="vertical"
      onBreakpointChange={(b) => {
        bp.current = b;
      }}
      onDragStop={persist}
      onResizeStop={persist}
    >
      {items.map((it) => (
        <div key={it.id} className="overflow-hidden">
          <ItemCard item={it} folders={folders} />
        </div>
      ))}
    </ResponsiveGrid>
  );
}
