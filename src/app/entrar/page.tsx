'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AuthCard } from '@/components/auth/auth-card';
import { PasswordField } from '@/components/auth/password-field';
import { useSubmit } from '@/components/auth/use-submit';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { api } from '@/lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { submit, error, pending } = useSubmit(async () => {
    await api('/api/auth/login', { method: 'POST', body: { email, password } });
    window.location.assign('/');
  });

  return (
    <AuthCard
      title="Entrar"
      subtitle="Acesse o seu painel."
      footer={
        <>
          Não tem conta?{' '}
          <Link href="/cadastro" className="font-medium text-blue-400 hover:underline">
            Cadastre-se
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="E-mail">
          <input
            type="email"
            className="field"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </Field>
        <PasswordField
          label="Senha"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        <div className="text-right">
          <Link href="/esqueci-senha" className="text-sm text-blue-400 hover:underline">
            Esqueci minha senha
          </Link>
        </div>
        <FormError message={error} />
        <Button type="submit" variant="primary" className="w-full" disabled={pending}>
          {pending ? 'Entrando...' : 'Entrar'}
        </Button>
      </form>
    </AuthCard>
  );
}
