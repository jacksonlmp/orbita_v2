'use client';

import clsx from 'clsx';
import { CheckCircle2, XCircle } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

type ToastTone = 'success' | 'error';

interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast deve ser usado dentro de ToastProvider');
  return context;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const push = useCallback((tone: ToastTone, message: string) => {
    const id = nextId.current++;
    setItems((current) => [...current.filter((item) => item.message !== message), { id, tone, message }]);
    const duration = tone === 'error' ? 9000 : 4000;
    setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), duration);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({ success: (message) => push('success', message), error: (message) => push('error', message) }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-5 top-5 z-[60] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className={clsx(
              'glass pointer-events-auto flex items-center gap-3 bg-[#10131c]/95 px-4 py-3 text-[15px] font-medium text-white',
              item.tone === 'success' ? 'border-ok/40' : 'border-danger/40',
            )}
          >
            {item.tone === 'success' ? (
              <CheckCircle2 size={20} className="shrink-0 text-green-400" />
            ) : (
              <XCircle size={20} className="shrink-0 text-red-400" />
            )}
            <span className="min-w-0 whitespace-pre-line break-words">{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
