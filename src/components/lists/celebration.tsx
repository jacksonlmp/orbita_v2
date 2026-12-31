'use client';

import { PartyPopper } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CARD_COLORS } from '@/components/cards/brands';

const PIECES = Array.from({ length: 90 }, (_, index) => ({
  left: (index * 37) % 100,
  delay: ((index * 13) % 20) / 25,
  duration: 2.2 + ((index * 7) % 12) / 10,
  drift: ((index * 29) % 160) - 80,
  color: CARD_COLORS[index % CARD_COLORS.length],
  round: index % 3 === 0,
}));

const DURATION_MS = 4500;

export function Celebration({ percent, message }: { percent: number; message: string }) {
  const previous = useRef(percent);
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    const reached = previous.current < 100 && percent === 100;
    previous.current = percent;
    if (percent < 100) setCelebrating(false);
    if (reached) setCelebrating(true);
  }, [percent]);

  useEffect(() => {
    if (!celebrating) return;
    const timer = setTimeout(() => setCelebrating(false), DURATION_MS);
    return () => clearTimeout(timer);
  }, [celebrating]);

  if (!celebrating) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" data-testid="celebration">
      {PIECES.map((piece, index) => (
        <span
          key={index}
          aria-hidden
          className={`absolute -top-4 h-3 w-2 animate-confetti motion-reduce:hidden ${piece.round ? 'rounded-full' : 'rounded-sm'}`}
          style={
            {
              left: `${piece.left}%`,
              backgroundColor: piece.color,
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
              '--drift': `${piece.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
      <div className="flex h-full items-center justify-center p-4">
        <p
          role="status"
          className="glass flex animate-pop items-center gap-3 bg-[#10131c] px-6 py-4 text-lg font-bold text-white motion-reduce:animate-none"
        >
          <PartyPopper size={32} className="shrink-0 text-warn" />
          {message}
        </p>
      </div>
    </div>
  );
}
