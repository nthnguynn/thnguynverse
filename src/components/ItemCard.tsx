"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import DOMPurify from "isomorphic-dompurify";
import type { Prisma } from "@prisma/client";
import type { FolderDTO } from "@/lib/types";
import { noteColorClass } from "@/lib/colors";
import { toggleTask, togglePin, deleteItem } from "@/app/actions/items";
import { NewItemForm } from "./NewItemForm";
import { Modal } from "./Modal";
import { IconFolder, IconPin, IconPencil, IconTrash, IconGrip } from "./icons";

export type ItemWithRel = Prisma.ItemGetPayload<{
  include: { attachments: true; folder: { select: { id: true; name: true } } };
}>;

function timeAgo(date: Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "vừa xong";
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return new Date(date).toLocaleDateString("vi-VN");
}

const isImage = (mime: string) => mime.startsWith("image/");

export function ItemCard({
  item,
  folders,
}: {
  item: ItemWithRel;
  folders: FolderDTO[];
}) {
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const colorClass = noteColorClass(item.color);

  return (
    <>
      <article
        className={`group relative rounded-xl border p-3 transition ${
          colorClass || "border-edge bg-surface/70 hover:border-edge-strong"
        } ${item.pinned ? "ring-2 ring-accent/40" : ""} ${
          pending ? "opacity-50" : ""
        } ${item.done ? "opacity-60" : ""}`}
      >
        <div className="flex items-start gap-2.5">
          {item.type === "TASK" && (
            <button
              onClick={() =>
                startTransition(() => toggleTask(item.id, !item.done))
              }
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] transition ${
                item.done
                  ? "border-accent bg-accent text-white"
                  : "border-edge-strong hover:border-accent"
              }`}
              aria-label="Đánh dấu hoàn thành"
            >
              {item.done && "✓"}
            </button>
          )}

          <div
            className="min-w-0 flex-1"
            onDoubleClick={() => setEditing(true)}
          >
            {item.title && (
              <h3
                className={`text-[15px] font-semibold leading-snug text-fg ${item.done ? "line-through" : ""}`}
              >
                {item.title}
              </h3>
            )}

            {item.content && (
              <div
                className="prose-note mt-1"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(item.content),
                }}
              />
            )}

            {item.attachments.length > 0 && (
              <div
                className={`mt-2.5 grid gap-2 ${
                  item.attachments.length === 1 ? "grid-cols-1" : "grid-cols-2"
                }`}
              >
                {item.attachments.map((a) =>
                  isImage(a.mimeType) ? (
                    <a
                      key={a.id}
                      href={a.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block overflow-hidden rounded-lg border border-edge"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={a.url}
                        alt={a.filename}
                        className="max-h-72 w-full object-cover transition hover:opacity-90"
                      />
                    </a>
                  ) : (
                    <a
                      key={a.id}
                      href={a.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 rounded-lg border border-edge bg-surface-2 px-2.5 py-1.5 text-xs text-fg-muted hover:border-edge-strong"
                    >
                      📄 {a.filename}
                    </a>
                  ),
                )}
              </div>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-fg-faint">
              {item.folder && (
                <Link
                  href={`/notes?type=${item.type}&folder=${item.folder.id}`}
                  className="flex items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 text-fg-muted hover:text-fg"
                >
                  <IconFolder className="h-3 w-3" />
                  {item.folder.name}
                </Link>
              )}
              {item.tags.map((t) => (
                <Link
                  key={t}
                  href={`/notes?tag=${encodeURIComponent(t)}`}
                  className="text-accent-soft/80 hover:text-accent-soft"
                >
                  #{t}
                </Link>
              ))}
              <span className="ml-auto">{timeAgo(item.createdAt)}</span>
            </div>
          </div>

          {/* Hành động — nổi đè góc phải, chỉ hiện khi rê chuột */}
          <div className="absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded-lg border border-edge bg-surface/85 p-0.5 opacity-0 shadow-sm backdrop-blur-sm transition focus-within:opacity-100 group-hover:opacity-100">
            <button
              type="button"
              title="Kéo để di chuyển"
              className="drag-handle cursor-grab rounded-md p-1 text-fg-faint transition hover:bg-surface-2 hover:text-fg active:cursor-grabbing"
            >
              <IconGrip className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() =>
                startTransition(() => togglePin(item.id, !item.pinned))
              }
              title={item.pinned ? "Bỏ ghim" : "Ghim"}
              className={`rounded-md p-1 hover:bg-surface-2 ${item.pinned ? "text-accent-soft" : "text-fg-faint"}`}
            >
              <IconPin className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setEditing(true)}
              title="Sửa"
              className="rounded-md p-1 text-fg-faint hover:bg-surface-2 hover:text-fg"
            >
              <IconPencil className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => {
                if (confirm("Xóa mục này?"))
                  startTransition(() => deleteItem(item.id));
              }}
              title="Xóa"
              className="rounded-md p-1 text-fg-faint hover:bg-red-500/15 hover:text-red-500"
            >
              <IconTrash className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </article>

      {editing && (
        <Modal onClose={() => setEditing(false)}>
          <NewItemForm
            folders={folders}
            editItem={{
              id: item.id,
              type: item.type,
              title: item.title ?? "",
              content: item.content ?? "",
              tags: item.tags,
              folderId: item.folderId,
              color: item.color,
            }}
            onDone={() => setEditing(false)}
            onClose={() => setEditing(false)}
            autoFocus
          />
        </Modal>
      )}
    </>
  );
}
