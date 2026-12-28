'use client';

import { LogOut } from 'lucide-react';
import { AuditLog } from '@/components/account/audit-log';
import { PasswordForm } from '@/components/account/password-form';
import { ProfileForm } from '@/components/account/profile-form';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';
import { logout, useUser } from '@/hooks/account';

export default function AccountPage() {
  const { data: user } = useUser();
  const toast = useToast();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Minha conta"
        subtitle={user?.email}
        action={
          <Button onClick={() => logout().catch((error: Error) => toast.error(error.message))}>
            <LogOut size={16} /> Sair
          </Button>
        }
      />
      <div className="grid gap-4 xl:grid-cols-2">
        {user && <ProfileForm user={user} />}
        <PasswordForm />
      </div>
      <AuditLog />
    </div>
  );
}
