'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AuthCard } from '@/components/auth/auth-card';
import { useSubmit } from '@/components/auth/use-submit';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { api } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { submit, error, pending } = useSubmit(async () => {
    await api('/api/auth/forgot', { method: 'POST', body: { email } });
    setSent(true);
  });

  return (
    <AuthCard
      title="Recuperar senha"
      subtitle="Enviaremos um link para você criar uma nova senha."
      footer={
        <Link href="/entrar" className="font-medium text-blue-400 hover:underline">
          Voltar para o login
        </Link>
      }
    >
      {sent ? (
        <p role="status" className="rounded-xl border border-ok/30 bg-ok/10 p-4 text-sm text-green-200">
          Se existir uma conta com esse e-mail, o link chegará em instantes. Ele vale por 30 minutos.
        </p>
      ) : (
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
          <FormError message={error} />
          <Button type="submit" variant="primary" className="w-full" disabled={pending}>
            {pending ? 'Enviando...' : 'Enviar link'}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
