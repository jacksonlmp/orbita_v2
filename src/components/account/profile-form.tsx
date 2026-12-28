'use client';

import { useState } from 'react';
import { useSubmit } from '@/components/auth/use-submit';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { useToast } from '@/components/ui/toast';
import { useUpdateProfile } from '@/hooks/account';
import type { UserDTO } from '@/types/account';

export function ProfileForm({ user }: { user: UserDTO }) {
  const [name, setName] = useState(user.name);
  const update = useUpdateProfile();
  const toast = useToast();
  const { submit, error, pending } = useSubmit(async () => {
    await update.mutateAsync({ name });
    toast.success('Nome atualizado');
  });

  return (
    <GlassCard className="p-6">
      <CardHeader title="Seus dados" />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome">
          <input className="field" value={name} onChange={(event) => setName(event.target.value)} required />
        </Field>
        <Field label="E-mail" hint="O e-mail é o seu login e não pode ser alterado.">
          <input className="field opacity-60" value={user.email} readOnly />
        </Field>
        <FormError message={error} />
        <Button type="submit" variant="primary" disabled={pending || name.trim() === user.name}>
          Salvar nome
        </Button>
      </form>
    </GlassCard>
  );
}
