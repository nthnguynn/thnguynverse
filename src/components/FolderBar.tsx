"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import type { ItemType } from "@prisma/client";
import type { FolderDTO } from "@/lib/types";
import { createFolder, renameFolder, deleteFolder } from "@/app/actions/folders";
import { IconFolder, IconPlus, IconPencil, IconTrash } from "./icons";

export function FolderBar({
  folders,
  type,
  activeFolderId,
}: {
  folders: FolderDTO[];
  type: ItemType;
  activeFolderId?: string;
}) {
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const q = params.get("q") ?? undefined;

  // Sắp xếp phẳng theo cây: cha trước, con sau (kèm độ sâu)
  const childrenOf = (pid: string | null) =>
    folders.filter((f) => f.parentId === pid);
  const ordered: { f: FolderDTO; depth: number }[] = [];
  const walk = (f: FolderDTO, depth: number) => {
    ordered.push({ f, depth });
    childrenOf(f.id).forEach((c) => walk(c, depth + 1));
  };
  childrenOf(null).forEach((r) => walk(r, 0));

  function hrefFor(id: string | null) {
    const sp = new URLSearchParams();
    sp.set("type", type);
    if (id) sp.set("folder", id);
    if (q) sp.set("q", q);
    return `/notes?${sp.toString()}`;
  }

  function addFolder(parentId: string | null) {
    const name = window.prompt(
      parentId ? "Tên thư mục con:" : "Tên thư mục mới:",
    );
    if (name && name.trim()) start(() => createFolder(name, type, parentId));
  }
  function rename(f: FolderDTO) {
    const name = window.prompt("Đổi tên thư mục:", f.name);
    if (name && name.trim() && name.trim() !== f.name)
      start(() => renameFolder(f.id, name));
  }
  function remove(f: FolderDTO) {
    if (
      window.confirm(
        `Xóa thư mục "${f.name}"?\n(Các mục bên trong về mục chung; thư mục con sẽ bị xóa)`,
      )
    )
      start(() => deleteFolder(f.id));
  }

  const chipBase =
    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition";

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${pending ? "opacity-60" : ""}`}
    >
      {/* Tất cả (bỏ chọn thư mục) */}
      <Link
        href={hrefFor(null)}
        className={`${chipBase} ${
          !activeFolderId
            ? "border-accent bg-accent/10 font-medium text-accent-soft"
            : "border-edge bg-surface text-fg-muted hover:border-edge-strong hover:text-fg"
        }`}
      >
        Tất cả
      </Link>

      {ordered.map(({ f, depth }) => {
        const isActive = activeFolderId === f.id;
        return (
          <span
            key={f.id}
            className={`${chipBase} ${
              isActive
                ? "border-accent bg-accent/10 font-medium text-accent-soft"
                : "border-edge bg-surface text-fg-muted hover:border-edge-strong hover:text-fg"
            }`}
          >
            {depth > 0 && <span className="text-fg-faint">›</span>}
            <Link href={hrefFor(f.id)} className="flex items-center gap-1.5">
              <IconFolder
                className={`h-4 w-4 ${isActive ? "text-accent-soft" : "text-fg-faint"}`}
              />
              <span className="max-w-[12rem] truncate">{f.name}</span>
            </Link>

            {/* Thao tác — hiện khi thư mục đang được chọn */}
            {isActive && (
              <span className="ml-1 flex items-center gap-0.5 border-l border-accent/30 pl-1.5">
                <button
                  type="button"
                  onClick={() => addFolder(f.id)}
                  title="Thêm thư mục con"
                  aria-label="Thêm thư mục con"
                  className="rounded-full p-0.5 text-accent-soft/80 transition hover:bg-accent/15 hover:text-accent-soft"
                >
                  <IconPlus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => rename(f)}
                  title="Đổi tên"
                  aria-label="Đổi tên thư mục"
                  className="rounded-full p-0.5 text-accent-soft/80 transition hover:bg-accent/15 hover:text-accent-soft"
                >
                  <IconPencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(f)}
                  title="Xóa"
                  aria-label="Xóa thư mục"
                  className="rounded-full p-0.5 text-accent-soft/80 transition hover:bg-red-500/15 hover:text-red-500"
                >
                  <IconTrash className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
          </span>
        );
      })}

      {/* Tạo thư mục mới (cấp trên cùng) */}
      <button
        type="button"
        onClick={() => addFolder(null)}
        title="Thư mục mới"
        className="inline-flex items-center gap-1 rounded-full border border-dashed border-edge-strong px-3 py-1.5 text-sm text-fg-faint transition hover:border-accent hover:text-accent-soft"
      >
        <IconPlus className="h-4 w-4" />
        Thư mục
      </button>
    </div>
  );
}
