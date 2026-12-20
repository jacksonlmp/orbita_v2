'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';

export function ConfirmDelete({
  open,
  title,
  message,
  pending,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  pending: boolean;
  onConfirm: (onError: (message: string) => void) => void;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) setError(null);
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <p className="text-gray-300">{message}</p>
        <FormError message={error} />
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="danger" disabled={pending} onClick={() => onConfirm(setError)}>
            Excluir
          </Button>
        </div>
      </div>
    </Modal>
  );
}
