import clsx from 'clsx';
import type { TagDTO } from '@/types/todos';

export function TagChip({
  tag,
  active = true,
  onClick,
  className,
}: {
  tag: Pick<TagDTO, 'name' | 'color'>;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const Component = onClick ? 'button' : 'span';
  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={clsx(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold tracking-wide transition',
        onClick && 'cursor-pointer hover:brightness-125',
        className,
      )}
      style={
        active
          ? { color: tag.color, borderColor: `${tag.color}55`, backgroundColor: `${tag.color}1F` }
          : { color: '#9CA3AF', borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'transparent' }
      }
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: active ? tag.color : '#6B7280' }}
      />
      {tag.name}
    </Component>
  );
}
