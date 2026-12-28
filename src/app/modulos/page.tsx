'use client';

import clsx from 'clsx';
import { Check, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { DashboardEditor } from '@/components/modules/dashboard-editor';
import { SidebarOrder } from '@/components/modules/sidebar-order';
import { ModuleIcon } from '@/components/ui/module-icon';
import { useToast } from '@/components/ui/toast';
import { useModuleMutation, useModules } from '@/hooks/finance';
import type { ModuleDTO } from '@/types/finance';

export default function ModulosPage() {
  const { data: modules, isLoading } = useModules();
  const toggle = useModuleMutation();
  const toast = useToast();

  const select = (module: ModuleDTO) => {
    toggle.mutate(
      { key: module.key, enabled: !module.enabled },
      {
        onSuccess: () =>
          toast.success(
            module.enabled
              ? `${module.name} removido da barra lateral`
              : `${module.name} adicionado à barra lateral`,
          ),
        onError: (error) => toast.error(error.message),
      },
    );
  };

  const selectChild = (module: ModuleDTO, child: ModuleDTO['children'][number]) => {
    toggle.mutate(
      { key: `${module.key}.${child.key}`, enabled: !child.enabled },
      {
        onSuccess: () =>
          toast.success(
            child.enabled
              ? `${child.name} removido da barra lateral`
              : `${child.name} adicionado à barra lateral`,
          ),
        onError: (error) => toast.error(error.message),
      },
    );
  };

  const activeCount = modules?.filter((module) => module.enabled).length ?? 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-white">Módulos</h1>
        <p className="mt-1 text-base text-gray-400">
          Selecione os módulos que você quer usar. Os escolhidos aparecem na barra lateral
          {modules ? ` (${activeCount} ativo${activeCount === 1 ? '' : 's'})` : ''}.
        </p>
      </div>

      {modules && <SidebarOrder modules={modules} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading && [0, 1, 2].map((index) => <GlassCard key={index} className="h-52 animate-pulse" />)}
        {modules?.map((module) => (
          <GlassCard
            key={module.key}
            className={clsx(
              'flex flex-col gap-4 p-6 transition',
              module.enabled && 'border-accent/50 bg-accent/10 shadow-glow',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={clsx(
                  'flex h-14 w-14 items-center justify-center rounded-2xl',
                  module.enabled ? 'bg-accent/20 text-blue-300' : 'bg-white/5 text-gray-300',
                )}
              >
                <ModuleIcon name={module.icon} size={26} />
              </div>
              {module.enabled && (
                <Badge tone="info">
                  <Check size={13} /> Ativo
                </Badge>
              )}
              {!module.implemented && !module.enabled && <Badge>Em breve</Badge>}
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-white">{module.name}</h2>
              <p className="mt-1 text-base text-gray-400">{module.description}</p>
              {!module.implemented && module.enabled && (
                <p className="mt-2 text-sm text-gray-500">Este módulo ainda está em construção.</p>
              )}
            </div>
            {module.enabled && module.children.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Submódulos
                </p>
                <ul className="space-y-1">
                  {module.children.map((child) => (
                    <li key={child.key} className="flex items-center gap-3 py-1.5">
                      <ModuleIcon name={child.icon} size={18} className="text-gray-400" />
                      <span className="flex-1 text-base text-gray-100">{child.name}</span>
                      {child.fixed ? (
                        <Badge>Fixo</Badge>
                      ) : (
                        <button
                          role="switch"
                          aria-checked={child.enabled}
                          aria-label={`Ativar ${child.name}`}
                          disabled={toggle.isPending}
                          onClick={() => selectChild(module, child)}
                          className={clsx(
                            'relative h-6 w-11 shrink-0 rounded-full transition',
                            child.enabled ? 'bg-accent' : 'bg-white/15',
                          )}
                        >
                          <span
                            className={clsx(
                              'absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all',
                              child.enabled ? 'left-[22px]' : 'left-0.5',
                            )}
                          />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Button
              variant={module.enabled ? 'ghost' : 'primary'}
              disabled={toggle.isPending}
              onClick={() => select(module)}
              className="w-full"
            >
              {module.enabled ? (
                'Remover da barra lateral'
              ) : (
                <>
                  <Plus size={17} /> Adicionar à barra lateral
                </>
              )}
            </Button>
          </GlassCard>
        ))}
      </div>

      {modules && <DashboardEditor modules={modules} />}
    </div>
  );
}
