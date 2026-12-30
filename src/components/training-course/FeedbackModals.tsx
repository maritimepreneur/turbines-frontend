"use client";

import { Check, Loader2, Trash2 } from "lucide-react";

export function ConfirmDeleteModal({
  title,
  itemName,
  description,
  isDeleting = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  itemName: string;
  description?: string;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
          <Trash2 size={22} />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-950">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Data <strong className="font-semibold text-slate-900">{itemName}</strong> akan dihapus permanen.{" "}
          {description ?? "Tindakan ini tidak dapat dibatalkan."}
        </p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Batalkan
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
          >
            {isDeleting && <Loader2 size={14} className="animate-spin" />}
            {isDeleting ? "Menghapus..." : "Hapus"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SuccessModal({
  title,
  description,
  onClose,
}: {
  title: string;
  description: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white px-6 py-8 text-center shadow-2xl"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <Check size={28} strokeWidth={2.5} />
        </div>
        <h3 className="mt-4 text-xl font-bold text-slate-950">{title}</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">
          {description}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 rounded-lg bg-sky-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
        >
          Selesai
        </button>
      </div>
    </div>
  );
}
