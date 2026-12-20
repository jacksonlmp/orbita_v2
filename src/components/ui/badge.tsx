import clsx from 'clsx';

type Tone = 'ok' | 'warn' | 'danger' | 'info' | 'neutral';

const tones: Record<Tone, string> = {
  ok: 'border-ok/25 bg-ok/10 text-green-300',
  warn: 'border-warn/25 bg-warn/10 text-amber-300',
  danger: 'border-danger/25 bg-danger/10 text-red-300',
  info: 'border-accent/25 bg-accent/10 text-blue-300',
  neutral: 'border-white/10 bg-white/5 text-gray-300',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-0.5 text-xs font-medium',
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
