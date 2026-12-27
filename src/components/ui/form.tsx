import clsx from 'clsx';
import type { ReactNode } from 'react';

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={clsx('inline-flex rounded-xl border border-white/10 bg-white/5 p-1', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={clsx(
            'flex-1 rounded-lg px-3.5 py-1.5 text-sm font-medium transition',
            value === option.value
              ? 'bg-accent/80 text-white shadow-glow'
              : 'text-gray-400 hover:text-gray-200',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="whitespace-pre-line rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-red-300"
    >
      {message}
    </p>
  );
}
