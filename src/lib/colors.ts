// Bảng màu nền cho note. Lớp CSS .note-<key> định nghĩa trong globals.css
export const NOTE_COLORS: { key: string; label: string; swatch: string }[] = [
  { key: "default", label: "Mặc định", swatch: "" },
  { key: "red", label: "Đỏ", swatch: "#ef4444" },
  { key: "orange", label: "Cam", swatch: "#f97316" },
  { key: "amber", label: "Vàng", swatch: "#f59e0b" },
  { key: "green", label: "Lục", swatch: "#22c55e" },
  { key: "teal", label: "Ngọc", swatch: "#14b8a6" },
  { key: "blue", label: "Lam", swatch: "#3b82f6" },
  { key: "indigo", label: "Chàm", swatch: "#6366f1" },
  { key: "purple", label: "Tím", swatch: "#a855f7" },
  { key: "pink", label: "Hồng", swatch: "#ec4899" },
  { key: "gray", label: "Xám", swatch: "#64748b" },
];

export function noteColorClass(color?: string | null): string {
  return color && color !== "default" ? `note-${color}` : "";
}
