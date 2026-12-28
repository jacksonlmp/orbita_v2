'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { useAudit } from '@/hooks/account';

const formatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'medium',
  timeZone: 'America/Sao_Paulo',
});

export function AuditLog() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useAudit(page);

  return (
    <GlassCard className="p-6">
      <CardHeader
        title="Audit Log"
        subtitle={data ? `${data.total} registros da sua conta, no horário de Brasília.` : undefined}
      />
      {isLoading && <p className="text-sm text-gray-400">Carregando...</p>}
      {data && data.items.length === 0 && <p className="text-sm text-gray-400">Nenhuma atividade ainda.</p>}
      {data && data.items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="py-2 pr-4 font-semibold">Quando</th>
                <th className="py-2 pr-4 font-semibold">Ação</th>
                <th className="py-2 pr-4 font-semibold">Item</th>
                <th className="py-2 font-semibold">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.items.map((item) => (
                <tr key={item.id}>
                  <td className="whitespace-nowrap py-2.5 pr-4 text-gray-400">
                    {formatter.format(new Date(item.createdAt))}
                  </td>
                  <td className="py-2.5 pr-4 text-gray-100">{item.action}</td>
                  <td className="py-2.5 pr-4 text-gray-300">{item.detail ?? '—'}</td>
                  <td className="py-2.5 text-gray-500" title={item.userAgent ?? undefined}>
                    {item.ip ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.pages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-sm text-gray-400">
          <Button onClick={() => setPage(page - 1)} disabled={page <= 1}>
            Anterior
          </Button>
          <span>
            {data.page} de {data.pages}
          </span>
          <Button onClick={() => setPage(page + 1)} disabled={page >= data.pages}>
            Próxima
          </Button>
        </div>
      )}
    </GlassCard>
  );
}
