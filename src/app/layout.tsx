import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { Providers } from '@/components/providers';
import { Sidebar } from '@/components/layout/sidebar';
import './globals.css';

export const metadata: Metadata = {
  title: 'Orbita',
  description: 'Seu painel pessoal: financeiro, projetos, carro, tarefas e leitura.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="font-sans antialiased">
        <Providers>
          <div className="flex min-h-screen gap-4 p-4">
            <Sidebar />
            <main className="min-w-0 flex-1">{children}</main>
          </div>
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
