import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'ghost' | 'danger';

const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-accent to-accent-violet text-white shadow-glow hover:brightness-110 disabled:opacity-50',
  ghost: 'border border-white/10 bg-white/5 text-gray-200 hover:bg-white/10 disabled:opacity-50',
  danger: 'border border-danger/30 bg-danger/10 text-red-300 hover:bg-danger/20 disabled:opacity-50',
};

export function Button({
  variant = 'ghost',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={clsx(
        'inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function IconButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={clsx(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-white/10 hover:text-gray-100 disabled:opacity-40',
        className,
      )}
      {...props}
    />
  );
}
