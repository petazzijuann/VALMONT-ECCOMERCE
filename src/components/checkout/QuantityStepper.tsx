"use client";

interface Props {
  value: number;
  /** Tope: unidades en stock. */
  max?: number;
  onChange: (value: number) => void;
  label: string;
  size?: "sm" | "md";
}

export default function QuantityStepper({ value, max, onChange, label, size = "md" }: Props) {
  const box = size === "sm" ? "h-9 w-9" : "h-11 w-11";
  const atMax = max !== undefined && max > 0 && value >= max;
  return (
    <div className="flex items-center border border-border" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        aria-label="Restar una unidad"
        className={`${box} text-base transition-colors hover:bg-muted`}
      >
        −
      </button>
      <span aria-live="polite" className="min-w-8 text-center text-sm tabular-nums">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={atMax}
        aria-label={atMax ? "No hay más unidades en stock" : "Sumar una unidad"}
        className={`${box} text-base transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent`}
      >
        +
      </button>
    </div>
  );
}
