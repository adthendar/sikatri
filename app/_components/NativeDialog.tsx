"use client";

import React, { useEffect, useRef } from "react";

export interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Dialog modal modern berbasis elemen native <dialog closedby="any"> (.showModal())
 * lengkap dengan fallback light-dismiss berbasis koordinat pointerdown/pointerup
 * untuk browser yang belum mendukung HTMLDialogElement.prototype.closedBy.
 */
export function NativeDialog({
  open,
  onClose,
  ariaLabel,
  className = "",
  children,
}: NativeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerDownOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // Set atribut closedby="any" secara imperatif agar kompatibel dengan React 19 & TS
    dialog.setAttribute("closedby", "any");

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    // Fallback light-dismiss bila browser belum mendukung closedBy native
    const supportsClosedBy =
      typeof HTMLDialogElement !== "undefined" &&
      "closedBy" in HTMLDialogElement.prototype;

    if (supportsClosedBy) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }

    const isOutsideDialogBox = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownOutsideRef.current =
        e.target === dialog && isOutsideDialogBox(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (
        pointerDownOutsideRef.current &&
        e.target === dialog &&
        isOutsideDialogBox(e)
      ) {
        dialog.close();
      }
      pointerDownOutsideRef.current = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={ariaLabel}
      className={[
        "bg-transparent p-0 border-0 outline-none overflow-visible",
        className,
      ].join(" ")}
    >
      {open ? children : null}
    </dialog>
  );
}
