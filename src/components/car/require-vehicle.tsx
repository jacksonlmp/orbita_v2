'use client';

import { Car, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { VehicleForm } from '@/components/car/vehicle-form';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { useVehicles } from '@/hooks/car';

export function RequireVehicle({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  const { data } = useVehicles();
  const [formOpen, setFormOpen] = useState(false);

  if (enabled && data && data.vehicles.length === 0) {
    return (
      <GlassCard className="flex flex-col items-center gap-3 p-12 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-accent">
          <Car size={26} />
        </div>
        <p className="text-lg font-semibold text-white">Nenhum veículo cadastrado</p>
        <p className="max-w-sm text-gray-400">
          Cadastre um veículo para registrar manutenções, gasolina e financiamento.
        </p>
        <Button variant="primary" onClick={() => setFormOpen(true)}>
          <Plus size={17} /> Cadastrar veículo
        </Button>
        <VehicleForm open={formOpen} onClose={() => setFormOpen(false)} vehicle={null} />
      </GlassCard>
    );
  }

  return <>{children}</>;
}
