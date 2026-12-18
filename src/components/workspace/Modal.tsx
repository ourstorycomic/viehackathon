"use client";
import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function Modal({
  title,
  description,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    const focusBefore = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    const frame = requestAnimationFrame(() =>
      dialog
        ?.querySelector<HTMLInputElement>("input, select, textarea")
        ?.focus(),
    );
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(frame);
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      focusBefore?.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialogRef}
      className={`workspace-dialog ${wide ? "dialog-wide" : ""}`}
      aria-labelledby="workspace-dialog-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            onClose();
        }
      }}
    >
      <header className="dialog-heading">
        <div>
          <h2 id="workspace-dialog-title">{title}</h2>
          {description && <p>{description}</p>}
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Đóng cửa sổ"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
