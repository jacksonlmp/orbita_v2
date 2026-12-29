'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AuthCard } from '@/components/auth/auth-card';
import { PasswordField } from '@/components/auth/password-field';
import { useSubmit } from '@/components/auth/use-submit';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { api } from '@/lib/api';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get('token');
    if (!value) return;
    setToken(value);
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  const { submit, error, pending } = useSubmit(async () => {
    await api('/api/auth/reset', { method: 'POST', body: { token, password, confirmPassword } });
    setDone(true);
  });

  return (
    <AuthCard
      title="Nova senha"
      subtitle="Escolha uma senha que você não usa em outro lugar."
      footer={
        <Link href="/entrar" className="font-medium text-blue-400 hover:underline">
          Ir para o login
        </Link>
      }
    >
      {done ? (
        <p role="status" className="rounded-lg border border-ok/30 bg-ok/10 p-4 text-sm text-green-200">
          Senha alterada. Entre com a nova senha.
        </p>
      ) : !token ? (
        <p className="text-sm text-gray-300">
          Abra o link que chegou no seu e-mail ou{' '}
          <Link href="/esqueci-senha" className="text-blue-400 hover:underline">
            peça um novo
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <PasswordField
            label="Nova senha"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            hint="Pelo menos 8 caracteres, com letras e números."
          />
          <PasswordField
            label="Confirmação de senha"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
          />
          <FormError message={error} />
          <Button type="submit" variant="primary" className="w-full" disabled={pending}>
            {pending ? 'Salvando...' : 'Salvar nova senha'}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
