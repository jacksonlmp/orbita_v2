'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useCarMutation } from '@/hooks/car';
import { api } from '@/lib/api';
import type { VehicleDTO } from '@/types/car';

const toInt = (value: string) => (value.trim() === '' ? null : Number(value.replace(/\D/g, '')));

export function VehicleForm({
  open,
  onClose,
  vehicle,
}: {
  open: boolean;
  onClose: () => void;
  vehicle: VehicleDTO | null;
}) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [plate, setPlate] = useState('');
  const [km, setKm] = useState('0');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setName(vehicle?.name ?? '');
    setBrand(vehicle?.brand ?? '');
    setModel(vehicle?.model ?? '');
    setYear(vehicle?.year ? String(vehicle.year) : '');
    setPlate(vehicle?.plate ?? '');
    setKm(String(vehicle?.currentKm ?? 0));
  }, [open, vehicle]);

  const save = useCarMutation(
    (payload: Omit<VehicleDTO, 'id'>) =>
      vehicle
        ? api<VehicleDTO>(`/api/car/vehicles/${vehicle.id}`, { method: 'PATCH', body: payload })
        : api<VehicleDTO>('/api/car/vehicles', { method: 'POST', body: payload }),
    () => (vehicle ? 'Veículo atualizado com sucesso' : 'Veículo cadastrado com sucesso'),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    save.mutate(
      {
        name,
        brand,
        model,
        year: toInt(year),
        plate: plate.trim() === '' ? null : plate.trim().toUpperCase(),
        currentKm: toInt(km) ?? 0,
      },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={vehicle ? 'Editar veículo' : 'Cadastrar veículo'} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome do veículo">
          <input
            className="field"
            placeholder="Ex.: Meu Civic"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <Field label="Marca">
            <input
              className="field"
              placeholder="Ex.: Honda"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              required
            />
          </Field>
          <Field label="Modelo">
            <input
              className="field"
              placeholder="Ex.: Civic EXL"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              required
            />
          </Field>
        </div>
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
          <Field label="Ano">
            <input
              className="field"
              inputMode="numeric"
              placeholder="2020"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          </Field>
          <Field label="Placa">
            <input
              className="field uppercase"
              placeholder="ABC1D23"
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
            />
          </Field>
          <Field label="Km atual">
            <input
              className="field"
              inputMode="numeric"
              value={km}
              onChange={(e) => setKm(e.target.value)}
              required
            />
          </Field>
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
