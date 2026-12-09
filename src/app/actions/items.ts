"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import type { ItemType } from "@prisma/client";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function parseTags(raw: FormDataEntryValue | null): string[] {
  return String(raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function saveFiles(files: File[]) {
  if (!files.length) return [];
  await mkdir(UPLOAD_DIR, { recursive: true });
  const saved = [];
  for (const file of files) {
    const ext = path.extname(file.name);
    const name = `${randomUUID()}${ext}`;
    const buf = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(UPLOAD_DIR, name), buf);
    saved.push({
      filename: file.name,
      url: `/uploads/${name}`,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
    });
  }
  return saved;
}

export async function createItem(formData: FormData): Promise<string | null> {
  const type = (String(formData.get("type") ?? "NOTE") as ItemType) || "NOTE";
  const title = String(formData.get("title") ?? "").trim() || null;
  const content = String(formData.get("content") ?? "").trim() || null;
  const folderId = String(formData.get("folderId") ?? "").trim() || null;
  const color = String(formData.get("color") ?? "").trim() || null;
  const tags = parseTags(formData.get("tags"));

  const files = formData
    .getAll("files")
    .filter((f): f is File => f instanceof File && f.size > 0);
  const attachments = await saveFiles(files);

  // Không tạo item rỗng hoàn toàn
  if (!title && !content && attachments.length === 0) return null;

  const created = await prisma.item.create({
    data: {
      type,
      title,
      content,
      tags,
      folderId,
      color: color && color !== "default" ? color : null,
      order: Date.now(),
      attachments: { create: attachments },
    },
  });

  revalidatePath("/notes");
  return created.id;
}

export async function updateItem(
  id: string,
  data: {
    title?: string | null;
    content?: string | null;
    tags?: string[];
    folderId?: string | null;
    color?: string | null;
  },
): Promise<void> {
  await prisma.item.update({
    where: { id },
    data: {
      title: data.title?.trim() || null,
      content: data.content?.trim() || null,
      tags: data.tags ?? [],
      folderId: data.folderId || null,
      color: data.color && data.color !== "default" ? data.color : null,
    },
  });
  revalidatePath("/notes");
}

export async function updateLayout(
  layout: { id: string; x: number; y: number; w: number; h: number }[],
): Promise<void> {
  if (!layout.length) return;
  await prisma.$transaction(
    layout.map((l) =>
      prisma.item.update({
        where: { id: l.id },
        data: { gridX: l.x, gridY: l.y, gridW: l.w, gridH: l.h, placed: true },
      }),
    ),
  );
  // Không revalidate để không reset bố cục đang thao tác
}

export async function reorderItems(ids: string[]): Promise<void> {
  const base = Date.now();
  await prisma.$transaction(
    ids.map((id, i) =>
      prisma.item.update({ where: { id }, data: { order: base - i } }),
    ),
  );
  revalidatePath("/notes");
}

export async function toggleTask(id: string, done: boolean): Promise<void> {
  await prisma.item.update({ where: { id }, data: { done } });
  revalidatePath("/notes");
}

export async function togglePin(id: string, pinned: boolean): Promise<void> {
  await prisma.item.update({ where: { id }, data: { pinned } });
  revalidatePath("/notes");
}

export async function deleteItem(id: string): Promise<void> {
  const item = await prisma.item.findUnique({
    where: { id },
    include: { attachments: true },
  });
  if (!item) return;

  // Xóa file vật lý kèm theo (bỏ qua lỗi nếu file không còn)
  for (const a of item.attachments) {
    const fp = path.join(process.cwd(), "public", a.url.replace(/^\//, ""));
    try {
      await unlink(fp);
    } catch {
      /* ignore */
    }
  }

  await prisma.item.delete({ where: { id } });
  revalidatePath("/notes");
}
