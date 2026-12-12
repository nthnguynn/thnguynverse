"use client";

import {
  useRef,
  useState,
  useEffect,
  useMemo,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import type { ItemType } from "@prisma/client";
import type { FolderDTO } from "@/lib/types";
import { createItem, updateItem } from "@/app/actions/items";
import { TagsInput } from "./TagsInput";
import { NOTE_COLORS, noteColorClass } from "@/lib/colors";

type Mode = "NOTE" | "TASK";

export type EditItem = {
  id: string;
  type: ItemType;
  title: string;
  content: string;
  tags: string[];
  folderId: string | null;
  color: string | null;
};

export function NewItemForm({
  folders = [],
  defaultType,
  defaultFolderId,
  editItem,
  onDone,
  onClose,
  autoFocus,
}: {
  folders?: FolderDTO[];
  defaultType?: ItemType;
  defaultFolderId?: string;
  editItem?: EditItem;
  onDone?: () => void;
  onClose?: () => void;
  autoFocus?: boolean;
}) {
  const isEdit = !!editItem;
  const [mode, setMode] = useState<Mode>(
    (editItem?.type as Mode) ?? (defaultType as Mode) ?? "NOTE",
  );
  const [title, setTitle] = useState(editItem?.title ?? "");
  const [folderId, setFolderId] = useState(
    editItem?.folderId ?? defaultFolderId ?? "",
  );
  const [tags, setTags] = useState<string[]>(editItem?.tags ?? []);
  const [color, setColor] = useState(editItem?.color ?? "default");
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [dirtyTick, setDirtyTick] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef(editItem?.content ?? "");
  const textRef = useRef("");
  const createdIdRef = useRef<string | null>(null);
  const savePromiseRef = useRef<Promise<void> | null>(null);
  const dirtyRef = useRef(false);
  const revisionRef = useRef(0);
  const firstRun = useRef(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveFnRef = useRef<() => Promise<void>>(async () => {});

  function markDirty() {
    dirtyRef.current = true;
    revisionRef.current += 1;
    setDirtyTick((t) => t + 1);
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: isEdit ? "Nội dung…" : "Bắt đầu viết…",
      }),
    ],
    content: editItem?.content ?? "",
    editorProps: {
      attributes: { class: "prose-note focus:outline-none" },
    },
    onCreate: ({ editor }) => {
      contentRef.current = editor.getHTML();
      textRef.current = editor.getText().trim();
    },
    onUpdate: ({ editor }) => {
      contentRef.current = editor.getHTML();
      textRef.current = editor.getText().trim();
      markDirty();
    },
    onBlur: () => maybeFlush(),
  });

  const folderOptions = useMemo(() => {
    const byParent = new Map<string | null, FolderDTO[]>();
    for (const f of folders.filter((f) => f.type === mode)) {
      const k = f.parentId;
      if (!byParent.has(k)) byParent.set(k, []);
      byParent.get(k)!.push(f);
    }
    const out: { id: string; name: string; depth: number }[] = [];
    const walk = (pid: string | null, d: number) => {
      for (const f of byParent.get(pid) ?? []) {
        out.push({ id: f.id, name: f.name, depth: d });
        walk(f.id, d + 1);
      }
    };
    walk(null, 0);
    return out;
  }, [folders, mode]);

  useEffect(() => {
    if (folderId && !folderOptions.some((o) => o.id === folderId))
      setFolderId("");
  }, [folderOptions, folderId]);

  const previews = useMemo(
    () =>
      files.map((f) =>
        f.type.startsWith("image/") ? URL.createObjectURL(f) : null,
      ),
    [files],
  );
  useEffect(() => {
    return () => previews.forEach((u) => u && URL.revokeObjectURL(u));
  }, [previews]);

  // ===== Auto-save =====
  const draftRef = useRef({ mode, title, folderId, tags, color, files });
  draftRef.current = { mode, title, folderId, tags, color, files };

  async function doSave() {
    if (savePromiseRef.current) {
      await savePromiseRef.current;
      if (dirtyRef.current) await doSave();
      return;
    }
    if (!dirtyRef.current) return;

    const savePromise = (async () => {
      setStatus("saving");

      // Keep saving until no edits were made while a request was in flight.
      while (dirtyRef.current) {
        const revision = revisionRef.current;
        const draft = draftRef.current;
        const html = contentRef.current;
        const text = textRef.current;
        const contentOut = text ? html : "";

        if (isEdit || createdIdRef.current) {
          await updateItem(editItem?.id ?? createdIdRef.current!, {
            title: draft.title,
            content: contentOut,
            tags: draft.tags,
            folderId: draft.folderId || null,
            color: draft.color,
          });
        } else {
          const hasContent = !!(
            draft.title.trim() ||
            text ||
            draft.files.length
          );
          if (!hasContent) {
            dirtyRef.current = false;
            break;
          }

          const fd = new FormData();
          fd.set("type", draft.mode);
          fd.set("title", draft.title);
          fd.set("content", contentOut);
          fd.set("folderId", draft.folderId);
          fd.set("color", draft.color);
          fd.set("tags", draft.tags.join(","));
          draft.files.forEach((f) => fd.append("files", f));
          const id = await createItem(fd);
          if (id) createdIdRef.current = id;
        }

        if (revisionRef.current === revision) dirtyRef.current = false;
      }

      setStatus("saved");
    })();

    savePromiseRef.current = savePromise;
    try {
      await savePromise;
    } catch (error) {
      setStatus("error");
      throw error;
    } finally {
      savePromiseRef.current = null;
    }
  }
  saveFnRef.current = doSave;

  function maybeFlush() {
    if (!dirtyRef.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    void doSave().catch(() => {});
  }

  // Lưu sau khi ngừng gõ 600ms
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void doSave().catch(() => {}), 600);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirtyTick]);

  // Lưu nốt khi đóng (unmount) nếu còn thay đổi chưa lưu
  useEffect(() => {
    return () => {
      if (dirtyRef.current) void saveFnRef.current().catch(() => {});
    };
  }, []);

  async function finish() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    try {
      await doSave();
      if (dirtyRef.current) await doSave();
      onDone?.();
    } catch {
      // Keep the editor open so the user can retry instead of losing the note.
    }
  }

  function addFiles(list: FileList | File[]) {
    if (isEdit) return;
    const incoming = Array.from(list);
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => f.name + f.size));
      return [...prev, ...incoming.filter((f) => !seen.has(f.name + f.size))];
    });
    markDirty();
  }
  function removeFile(i: number) {
    setFiles((prev) => prev.filter((_, idx) => idx !== i));
    markDirty();
  }
  function onPaste(e: ClipboardEvent) {
    const imgs = Array.from(e.clipboardData.files).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (imgs.length) addFiles(imgs);
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  }

  function setLink() {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Dán liên kết:", prev ?? "https://");
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: url.trim() })
      .run();
  }

  function onFormKey(e: KeyboardEvent) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void finish();
    }
  }

  const today = new Date().toLocaleDateString("vi-VN", {
    day: "numeric",
    month: "long",
  });

  const tools = editor
    ? [
        {
          label: "B",
          title: "Đậm",
          active: editor.isActive("bold"),
          run: () => editor.chain().focus().toggleBold().run(),
        },
        {
          label: "I",
          title: "Nghiêng",
          active: editor.isActive("italic"),
          run: () => editor.chain().focus().toggleItalic().run(),
        },
        {
          label: "H",
          title: "Tiêu đề",
          active: editor.isActive("heading", { level: 2 }),
          run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        },
        {
          label: "•",
          title: "Danh sách",
          active: editor.isActive("bulletList"),
          run: () => editor.chain().focus().toggleBulletList().run(),
        },
        {
          label: "1.",
          title: "Danh sách số",
          active: editor.isActive("orderedList"),
          run: () => editor.chain().focus().toggleOrderedList().run(),
        },
        {
          label: "🔗",
          title: "Liên kết",
          active: editor.isActive("link"),
          run: setLink,
        },
        {
          label: "</>",
          title: "Code",
          active: editor.isActive("code"),
          run: () => editor.chain().focus().toggleCode().run(),
        },
        {
          label: "❝",
          title: "Trích dẫn",
          active: editor.isActive("blockquote"),
          run: () => editor.chain().focus().toggleBlockquote().run(),
        },
      ]
    : [];

  return (
    <div
      onKeyDown={onFormKey}
      onPaste={onPaste}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      className={`flex max-h-[85vh] flex-col overflow-hidden rounded-[28px] shadow-2xl ring-1 transition ${
        color !== "default" ? noteColorClass(color) : "bg-surface"
      } ${dragOver ? "ring-2 ring-accent" : "ring-black/5"}`}
    >
      {/* Thanh trên */}
      <div className="flex items-center justify-between px-4 py-2.5">
        <span className="min-w-[72px] text-xs text-fg-faint">
          {status === "saving"
            ? "Đang lưu…"
            : status === "saved"
              ? "Đã lưu ✓"
              : status === "error"
                ? "Không lưu được"
              : ""}
        </span>

        {isEdit ? (
          <span className="text-[13px] font-medium text-fg-muted">
            {mode === "NOTE" ? "Sửa ghi chú" : "Sửa việc"}
          </span>
        ) : (
          <div className="flex rounded-full bg-surface-2 p-0.5 text-[13px]">
            {(["NOTE", "TASK"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  markDirty();
                }}
                className={`rounded-full px-3 py-1 transition ${
                  mode === m
                    ? "bg-surface text-fg shadow-sm"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                {m === "NOTE" ? "Ghi chú" : "Việc"}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => void finish()}
          disabled={status === "saving"}
          className="min-w-[72px] text-right text-sm font-semibold text-accent transition hover:text-accent-soft disabled:opacity-50"
        >
          Xong
        </button>
      </div>

      {/* Trang giấy */}
      <div className="flex-1 overflow-y-auto px-6 pb-4">
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            markDirty();
          }}
          onBlur={maybeFlush}
          placeholder={mode === "TASK" ? "Việc cần làm" : "Tiêu đề"}
          autoFocus={autoFocus}
          className="w-full bg-transparent pt-1 text-2xl font-bold text-fg outline-none placeholder:text-fg-faint/70"
        />

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-fg-faint">
          <span>{today}</span>
          {folderOptions.length > 0 && (
            <>
              <span>·</span>
              <select
                value={folderId}
                onChange={(e) => {
                  setFolderId(e.target.value);
                  markDirty();
                }}
                className="max-w-[12rem] cursor-pointer truncate bg-transparent text-[13px] text-fg-faint outline-none hover:text-fg-muted"
              >
                <option value="">📁 Mục chung</option>
                {folderOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {`${"  ".repeat(o.depth)}📁 ${o.name}`}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="mt-3">
          <EditorContent editor={editor} />
        </div>

        {files.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {files.map((f, i) => (
              <div
                key={f.name + f.size}
                className="group relative overflow-hidden rounded-xl border border-edge bg-surface-2"
              >
                {previews[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previews[i]!}
                    alt={f.name}
                    className="h-20 w-20 object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-28 flex-col justify-center px-2 text-[11px] text-fg-muted">
                    <span>📄</span>
                    <span className="truncate">{f.name}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeFile(i)}
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs text-white opacity-0 transition group-hover:opacity-100"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {NOTE_COLORS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => {
                setColor(c.key);
                markDirty();
              }}
              title={c.label}
              className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] transition ${
                color === c.key
                  ? "ring-2 ring-accent ring-offset-1 ring-offset-surface"
                  : "hover:scale-110"
              } ${c.key === "default" ? "border-edge-strong text-fg-faint" : "border-black/10"}`}
              style={c.swatch ? { backgroundColor: c.swatch } : undefined}
            >
              {c.key === "default" ? "∅" : ""}
            </button>
          ))}
        </div>

        <div className="mt-3">
          <TagsInput
            value={tags}
            onChange={(t) => {
              setTags(t);
              markDirty();
            }}
            bare
          />
        </div>
      </div>

      {/* Thanh định dạng */}
      <div className="flex items-center gap-0.5 border-t border-edge/60 bg-surface/80 px-3 py-2 backdrop-blur">
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            title={t.title}
            onClick={t.run}
            className={`h-8 min-w-8 rounded-lg px-1.5 text-[13px] transition hover:bg-surface-2 ${
              t.active ? "bg-surface-2 text-accent" : "text-fg-muted hover:text-fg"
            }`}
          >
            {t.label}
          </button>
        ))}

        {!isEdit && (
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Đính kèm"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-fg-muted transition hover:bg-surface-2 hover:text-fg"
            >
              📎
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
