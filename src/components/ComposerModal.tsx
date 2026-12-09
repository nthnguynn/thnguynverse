"use client";

import { useState } from "react";
import type { ItemType } from "@prisma/client";
import type { FolderDTO } from "@/lib/types";
import { NewItemForm } from "./NewItemForm";
import { Modal } from "./Modal";
import { IconPlus } from "./icons";

export function ComposerModal({
  folders,
  defaultType,
  defaultFolderId,
}: {
  folders: FolderDTO[];
  defaultType?: ItemType;
  defaultFolderId?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Thêm mới"
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-xl shadow-accent/30 transition hover:scale-105 hover:bg-accent-soft"
      >
        <IconPlus className="h-7 w-7" />
      </button>

      {open && (
        <Modal onClose={() => setOpen(false)}>
          <NewItemForm
            folders={folders}
            defaultType={defaultType}
            defaultFolderId={defaultFolderId}
            onDone={() => setOpen(false)}
            onClose={() => setOpen(false)}
            autoFocus
          />
        </Modal>
      )}
    </>
  );
}
