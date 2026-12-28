'use client';

import clsx from 'clsx';
import { Car, Check, ChevronsUpDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { VehicleForm } from '@/components/car/vehicle-form';
import { Button, IconButton } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { useCarMutation, useVehicles } from '@/hooks/car';
import { api } from '@/lib/api';
import type { VehicleDTO } from '@/types/car';

export function VehicleSwitcher() {
  const { data } = useVehicles();
  const [listOpen, setListOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VehicleDTO | null>(null);
  const [deleting, setDeleting] = useState<VehicleDTO | null>(null);

  const select = useCarMutation(
    (id: string) => api('/api/car/selected-vehicle', { method: 'PUT', body: { id } }),
    'Veículo selecionado',
  );
  const remove = useCarMutation(
    (id: string) => api(`/api/car/vehicles/${id}`, { method: 'DELETE' }),
    'Veículo excluído',
  );

  const vehicles = data?.vehicles ?? [];
  const current = vehicles.find((vehicle) => vehicle.id === data?.selectedId) ?? null;

  const openForm = (vehicle: VehicleDTO | null) => {
    setEditing(vehicle);
    setFormOpen(true);
  };

  return (
    <>
      {current ? (
        <button
          onClick={() => setListOpen(true)}
          className="glass flex items-center gap-3 px-4 py-2 text-left transition hover:bg-white/[0.07]"
          aria-label="Trocar veículo"
        >
          <Car size={20} className="text-accent" />
          <span>
            <span className="block text-xs text-gray-400">Veículo</span>
            <span className="block text-base font-semibold text-white">{current.name}</span>
          </span>
          <span className="ml-2 flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-gray-300">
            <ChevronsUpDown size={13} /> Trocar
          </span>
        </button>
      ) : (
        <Button variant="primary" onClick={() => openForm(null)}>
          <Plus size={17} /> Cadastrar veículo
        </Button>
      )}

      <Modal open={listOpen} onClose={() => setListOpen(false)} title="Selecionar veículo" size="lg">
        <div className="space-y-3">
          <ul className="space-y-2">
            {vehicles.map((vehicle) => {
              const active = vehicle.id === data?.selectedId;
              return (
                <li key={vehicle.id}>
                  <GlassCard
                    className={clsx(
                      'flex items-center gap-3 p-3 transition',
                      active ? 'border-accent shadow-glow' : 'hover:bg-white/[0.07]',
                    )}
                  >
                    <button
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      onClick={() =>
                        active
                          ? setListOpen(false)
                          : select.mutate(vehicle.id, { onSuccess: () => setListOpen(false) })
                      }
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-accent">
                        {active ? <Check size={18} /> : <Car size={18} />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-white">{vehicle.name}</span>
                        <span className="block truncate text-sm text-gray-400">
                          {vehicle.brand} {vehicle.model}
                          {vehicle.year ? ` · ${vehicle.year}` : ''}
                          {vehicle.plate ? ` · ${vehicle.plate}` : ''}
                        </span>
                        <span className="block truncate text-xs text-gray-500">
                          {vehicle.currentKm.toLocaleString('pt-BR')} km
                        </span>
                      </span>
                    </button>
                    <IconButton aria-label={`Editar ${vehicle.name}`} onClick={() => openForm(vehicle)}>
                      <Pencil size={15} />
                    </IconButton>
                    <IconButton aria-label={`Excluir ${vehicle.name}`} onClick={() => setDeleting(vehicle)}>
                      <Trash2 size={15} />
                    </IconButton>
                  </GlassCard>
                </li>
              );
            })}
          </ul>
          <Button onClick={() => openForm(null)} className="w-full">
            <Plus size={17} /> Adicionar veículo
          </Button>
        </div>
      </Modal>

      <VehicleForm open={formOpen} onClose={() => setFormOpen(false)} vehicle={editing} />
      <ConfirmDelete
        open={deleting !== null}
        title="Excluir veículo"
        message={`Excluir "${deleting?.name ?? ''}" remove também as manutenções, os abastecimentos, o IPVA, os seguros e os financiamentos desse veículo (inclusive as parcelas no Fluxo Mensal). Esta ação não pode ser desfeita.`}
        pending={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={(onError) =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => setDeleting(null),
            onError: (e) => onError(e.message),
          })
        }
      />
    </>
  );
}
