'use client';

import { useState } from 'react';
import { PasswordField } from '@/components/auth/password-field';
import { useSubmit } from '@/components/auth/use-submit';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { useToast } from '@/components/ui/toast';
import { useChangePassword } from '@/hooks/account';

const EMPTY = { currentPassword: '', password: '', confirmPassword: '' };

export function PasswordForm() {
  const [form, setForm] = useState(EMPTY);
  const set = (key: keyof typeof EMPTY) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const change = useChangePassword();
  const toast = useToast();
  const { submit, error, pending } = useSubmit(async () => {
    await change.mutateAsync(form);
    setForm(EMPTY);
    toast.success('Senha alterada');
  });

  return (
    <GlassCard className="p-6">
      <CardHeader title="Trocar senha" subtitle="Os outros dispositivos conectados serão desconectados." />
      <form onSubmit={submit} className="space-y-4">
        <PasswordField
          label="Senha atual"
          value={form.currentPassword}
          onChange={set('currentPassword')}
          autoComplete="current-password"
        />
        <PasswordField
          label="Nova senha"
          value={form.password}
          onChange={set('password')}
          autoComplete="new-password"
          hint="Pelo menos 8 caracteres, com letras e números."
        />
        <PasswordField
          label="Confirmação da nova senha"
          value={form.confirmPassword}
          onChange={set('confirmPassword')}
          autoComplete="new-password"
        />
        <FormError message={error} />
        <Button type="submit" variant="primary" disabled={pending}>
          Trocar senha
        </Button>
      </form>
    </GlassCard>
  );
}
