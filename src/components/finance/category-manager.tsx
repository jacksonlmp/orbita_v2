'use client';

import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useCategories, useCategoryMutation } from '@/hooks/finance';
import { api } from '@/lib/api';

const PALETTE = ['#3B82F6', '#8B5CF6', '#06B6D4', '#22C55E', '#F59E0B', '#EF4444', '#EC4899', '#64748B'];

export function CategoryManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: categories } = useCategories();
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]);
  const [error, setError] = useState<string | null>(null);

  const create = useCategoryMutation(
    (payload: { name: string; color: string }) => api('/api/categories', { method: 'POST', body: payload }),
    (payload) => `Categoria "${payload.name}" criada com sucesso`,
  );
  const remove = useCategoryMutation(
    (id: string) => api(`/api/categories/${id}`, { method: 'DELETE' }),
    'Categoria excluída',
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    create.mutate(
      { name, color },
      {
        onSuccess: () => {
          setName('');
          setError(null);
        },
        onError: (err) => setError(err.message),
      },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Categorias">
      <ul className="mb-4 max-h-64 space-y-1.5 overflow-y-auto">
        {categories?.map((category) => (
          <li key={category.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white/5">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: category.color }} />
            <span className="flex-1 text-sm text-gray-200">{category.name}</span>
            {category.system ? (
              <Badge>Fixa</Badge>
            ) : (
              <IconButton aria-label={`Excluir ${category.name}`} onClick={() => remove.mutate(category.id)}>
                <Trash2 size={14} />
              </IconButton>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="space-y-3 border-t border-white/10 pt-4">
        <div className="flex gap-2">
          <input
            className="field"
            placeholder="Nova categoria"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" disabled={create.isPending}>
            Adicionar
          </Button>
        </div>
        <div className="flex gap-2">
          {PALETTE.map((option) => (
            <button
              key={option}
              type="button"
              aria-label={`Cor ${option}`}
              onClick={() => setColor(option)}
              className="h-6 w-6 rounded-full border-2 transition"
              style={{ backgroundColor: option, borderColor: color === option ? '#fff' : 'transparent' }}
            />
          ))}
        </div>
        <FormError message={error} />
      </form>
    </Modal>
  );
}
