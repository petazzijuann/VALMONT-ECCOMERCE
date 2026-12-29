"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Upload } from "lucide-react";

const MAX_BYTES = 4 * 1024 * 1024;

/** Las fotos de celular suelen pesar más que el límite: se achican antes de subir. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 1_500_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], "comprobante.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // formato que el navegador no abre (p. ej. HEIC): va tal cual
  }
}

export default function ProofUpload({ orderId, uploaded }: { orderId: string; uploaded: boolean }) {
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error">(uploaded ? "done" : "idle");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleFile(original: File | undefined) {
    if (!original) return;
    setStatus("uploading");
    setError("");
    try {
      const file = await shrink(original);
      if (file.size > MAX_BYTES) throw new Error("El archivo pesa más de 4 MB. Probá con una captura de pantalla.");

      const formData = new FormData();
      formData.append("file", file);
      const up = await fetch("/api/upload", { method: "POST", body: formData });
      const upData = await up.json().catch(() => ({})) as { url?: string; error?: string };
      if (!up.ok || !upData.url) throw new Error(upData.error ?? "No se pudo subir el archivo. Intentá de nuevo.");

      const res = await fetch(`/api/orders/${orderId}/confirm`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ payment_proof_url: upData.url }),
      });
      if (!res.ok) throw new Error("No se pudo guardar el comprobante. Intentá de nuevo.");

      setStatus("done");
      router.refresh();
    } catch (err) {
      setError(err instanceof TypeError ? "Parece que no hay conexión. Intentá de nuevo." : (err as Error).message);
      setStatus("error");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-label="Archivo del comprobante"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {status === "done" && (
        <p role="status" className="mb-3 flex items-center gap-2 text-sm">
          <Check size={16} /> Recibimos tu comprobante. Lo revisamos y te confirmamos.
        </p>
      )}
      <button
        type="button"
        disabled={status === "uploading"}
        onClick={() => inputRef.current?.click()}
        className={`flex w-full items-center justify-center gap-2 py-4 text-sm font-bold tracking-widest transition-colors disabled:opacity-60 ${
          status === "done"
            ? "border border-brand-cream/40 hover:bg-brand-cream/10"
            : "bg-brand-cream text-brand-green hover:bg-white"
        }`}
      >
        <Upload size={16} />
        {status === "uploading" ? "SUBIENDO…" : status === "done" ? "CAMBIAR COMPROBANTE" : "SUBIR COMPROBANTE"}
      </button>
      {error && <p role="alert" className="mt-3 bg-white px-3 py-2 text-sm text-valmont-error">{error}</p>}
    </div>
  );
}
