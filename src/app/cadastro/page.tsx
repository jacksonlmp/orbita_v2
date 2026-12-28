'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AuthCard } from '@/components/auth/auth-card';
import { PasswordField } from '@/components/auth/password-field';
import { useSubmit } from '@/components/auth/use-submit';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { api } from '@/lib/api';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const { submit, error, pending } = useSubmit(async () => {
    await api('/api/auth/register', { method: 'POST', body: form });
    window.location.assign('/');
  });

  return (
    <AuthCard
      title="Criar conta"
      subtitle="Leva menos de um minuto."
      footer={
        <>
          Já tem conta?{' '}
          <Link href="/entrar" className="font-medium text-blue-400 hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome">
          <input
            className="field"
            value={form.name}
            onChange={(event) => set('name')(event.target.value)}
            autoComplete="name"
            required
          />
        </Field>
        <Field label="E-mail">
          <input
            type="email"
            className="field"
            value={form.email}
            onChange={(event) => set('email')(event.target.value)}
            autoComplete="email"
            required
          />
        </Field>
        <PasswordField
          label="Senha"
          value={form.password}
          onChange={set('password')}
          autoComplete="new-password"
          hint="Pelo menos 8 caracteres, com letras e números."
        />
        <PasswordField
          label="Confirmação de senha"
          value={form.confirmPassword}
          onChange={set('confirmPassword')}
          autoComplete="new-password"
        />
        <FormError message={error} />
        <Button type="submit" variant="primary" className="w-full" disabled={pending}>
          {pending ? 'Criando...' : 'Criar conta'}
        </Button>
      </form>
    </AuthCard>
  );
}
