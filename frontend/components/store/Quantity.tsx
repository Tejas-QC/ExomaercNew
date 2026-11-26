"use client";

export default function Quantity({ value, onChange, max = 999, disabled = false, label = "Quantity" }: {
  value: string; onChange: (value: string) => void; max?: number; disabled?: boolean; label?: string;
}) {
  const count = Number(value);
  return <div className="qty-control" role="group" aria-label={label}>
    <button type="button" aria-label={`Decrease ${label.toLowerCase()}`} disabled={disabled || count <= 1}
      onClick={() => onChange(String(count - 1))}>−</button>
    <input type="number" min={1} max={Math.max(1, max)} required value={value} disabled={disabled}
      aria-label={label} onChange={(event) => onChange(event.target.value)} />
    <button type="button" aria-label={`Increase ${label.toLowerCase()}`} disabled={disabled || count >= max}
      onClick={() => onChange(String(Math.max(1, count + 1)))}>+</button>
  </div>;
}
