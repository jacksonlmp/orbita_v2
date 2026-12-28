'use client';

import { useLayoutEffect, useRef } from 'react';
import { completeMoneyInput, maskMoneyInput } from '@/lib/money';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  value: string;
  onChange: (value: string) => void;
};

const significant = (text: string) => text.replace(/[^\d,-]/g, '').length;

export function MoneyInput({ value, onChange, onFocus, onBlur, ...props }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  useLayoutEffect(() => {
    const input = ref.current;
    const keep = caret.current;
    caret.current = null;
    if (!input || document.activeElement !== input) return;
    if (keep === null) return input.select();
    let position = 0;
    while (position < value.length && significant(value.slice(0, position)) < keep) position += 1;
    input.setSelectionRange(position, position);
  }, [value]);

  const change = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { value: raw, selectionStart } = event.target;
    const typedDot = raw.length === value.length + 1 && raw[(selectionStart ?? 1) - 1] === '.';
    const pastedDecimal = raw.length > value.length + 1 && /^-?\d+\.\d{1,2}$/.test(raw);
    const text = typedDot
      ? `${raw.slice(0, selectionStart! - 1)},${raw.slice(selectionStart!)}`
      : pastedDecimal
        ? raw.replace('.', ',')
        : raw;
    caret.current = significant(text.slice(0, selectionStart ?? text.length));
    onChange(maskMoneyInput(text));
  };

  return (
    <input
      {...props}
      ref={ref}
      inputMode="decimal"
      value={value}
      onChange={change}
      onFocus={(event) => {
        event.target.select();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        caret.current = null;
        onChange(completeMoneyInput(value));
        onBlur?.(event);
      }}
    />
  );
}
