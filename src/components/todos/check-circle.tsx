import { Check } from 'lucide-react';
import { priorityColor } from './priority';

export function CheckCircle({
  checked,
  priority,
  onToggle,
  label,
}: {
  checked: boolean;
  priority: number;
  onToggle: () => void;
  label: string;
}) {
  const color = priorityColor(priority);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      className="group mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition"
      style={{ borderColor: color, backgroundColor: checked ? color : `${color}14` }}
    >
      <Check
        size={12}
        strokeWidth={3}
        className={checked ? 'text-black/70' : 'text-transparent group-hover:text-white/70'}
      />
    </button>
  );
}
