'use client';

import clsx from 'clsx';
import { ArrowDown, ArrowUp, GripVertical, ImagePlus, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Hero } from '@/components/dashboard/hero';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { Field } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { useToast } from '@/components/ui/toast';
import {
  BANNER_THEMES,
  DEFAULT_LAYOUT,
  SIZE_LABELS,
  WIDGET_SIZES,
  WIDGETS,
  type Banner,
  type BannerTheme,
  type DashboardLayout,
  type WidgetConfig,
  type WidgetSize,
} from '@/domain/dashboard/layout';
import { moveInList } from '@/domain/projects/ordering';
import { useDashboardLayout, useSaveDashboardLayout } from '@/hooks/dashboard';
import { resizeImage } from '@/lib/image';
import type { ModuleDTO } from '@/types/finance';

const isModuleActive = (modules: ModuleDTO[], path: string) => {
  const [key, child] = path.split('.');
  const found = modules.find((module) => module.key === key && module.enabled);
  return Boolean(found && (!child || found.children.some((item) => item.key === child && item.enabled)));
};

export function DashboardEditor({ modules }: { modules: ModuleDTO[] }) {
  const { data: saved } = useDashboardLayout();
  const save = useSaveDashboardLayout();
  const toast = useToast();
  const [draft, setDraft] = useState<DashboardLayout | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  useEffect(() => {
    if (saved) setDraft(saved);
  }, [saved]);

  if (!draft) return null;

  const { banner, widgets } = draft;
  const ids = widgets.map((widget) => widget.id as string);
  const changed = JSON.stringify(draft) !== JSON.stringify(saved);

  const editBanner = (patch: Partial<Banner>) => setDraft({ ...draft, banner: { ...banner, ...patch } });
  const editWidget = (id: string, patch: Partial<WidgetConfig>) =>
    setDraft({
      ...draft,
      widgets: widgets.map((widget) => (widget.id === id ? { ...widget, ...patch } : widget)),
    });
  const move = (id: string, toIndex: number) => {
    if (toIndex < 0 || toIndex >= ids.length) return;
    const order = moveInList(ids, id, toIndex);
    setDraft({ ...draft, widgets: order.map((key) => widgets.find((widget) => widget.id === key)!) });
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    try {
      editBanner({ image: await resizeImage(file) });
    } catch {
      toast.error('Não foi possível usar essa imagem. Tente um arquivo JPG, PNG ou WebP.');
    }
  };

  return (
    <GlassCard className="space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="card-title text-lg font-semibold text-white">Personalizar Dashboard</h2>
          <p className="mt-1 text-sm text-gray-400">
            Escolha o que aparece, o tamanho e a ordem de cada card, e deixe o banner do seu jeito.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setDraft(DEFAULT_LAYOUT)}>
            <RotateCcw size={15} /> Restaurar padrão
          </Button>
          <Button variant="primary" disabled={!changed || save.isPending} onClick={() => save.mutate(draft)}>
            Salvar dashboard
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <p className="label">Banner</p>
        <Hero pendingCount={0} monthLabel="este mês" banner={banner} />
        <Field label="Frase principal">
          <input
            className="field"
            value={banner.title}
            maxLength={120}
            placeholder="Deixe vazio para esconder"
            onChange={(event) => editBanner({ title: event.target.value })}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-gray-300">
          {(
            [
              ['showGreeting', 'Saudação com meu nome'],
              ['showSummary', 'Resumo de contas pendentes'],
              ['showArt', 'Desenho à direita'],
            ] as const
          ).map(([field, label]) => (
            <label key={field} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-blue-500"
                checked={banner[field]}
                onChange={(event) => editBanner({ [field]: event.target.checked })}
              />
              {label}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Cor do banner"
            className="field !w-auto"
            value={banner.theme}
            onChange={(event) => editBanner({ theme: event.target.value as BannerTheme })}
          >
            {Object.entries(BANNER_THEMES).map(([value, theme]) => (
              <option key={value} value={value}>
                Cor: {theme.label}
              </option>
            ))}
          </select>
          <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-gray-200 hover:bg-white/10">
            <ImagePlus size={16} /> {banner.image ? 'Trocar imagem' : 'Usar uma imagem de fundo'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => {
                void upload(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </label>
          {banner.image && <Button onClick={() => editBanner({ image: null })}>Remover imagem</Button>}
        </div>
      </div>

      <div>
        <p className="label">Cards</p>
        <ol className="space-y-2">
          {widgets.map((widget, index) => {
            const info = WIDGETS.find((item) => item.id === widget.id)!;
            const inactive = 'module' in info && !isModuleActive(modules, info.module);
            return (
              <li
                key={widget.id}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', widget.id);
                  setDragging(widget.id);
                }}
                onDragOver={(event) => dragging && event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragging) move(dragging, index);
                  setDragging(null);
                }}
                onDragEnd={() => setDragging(null)}
                className={clsx(
                  'flex cursor-grab flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3',
                  dragging === widget.id && 'opacity-50',
                )}
              >
                <GripVertical size={16} className="text-gray-500" />
                <label className="flex min-w-[180px] flex-1 items-center gap-2 text-sm font-bold text-gray-100">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-blue-500"
                    checked={widget.visible}
                    onChange={(event) => editWidget(widget.id, { visible: event.target.checked })}
                  />
                  {info.name}
                </label>
                {inactive && <Badge>Módulo desativado</Badge>}
                <select
                  aria-label={`Tamanho de ${info.name}`}
                  className="field !h-9 !w-auto"
                  value={widget.size}
                  onChange={(event) =>
                    editWidget(widget.id, { size: Number(event.target.value) as WidgetSize })
                  }
                >
                  {WIDGET_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {SIZE_LABELS[size]}
                    </option>
                  ))}
                </select>
                <IconButton
                  aria-label={`Subir ${info.name}`}
                  disabled={index === 0}
                  onClick={() => move(widget.id, index - 1)}
                >
                  <ArrowUp size={15} />
                </IconButton>
                <IconButton
                  aria-label={`Descer ${info.name}`}
                  disabled={index === widgets.length - 1}
                  onClick={() => move(widget.id, index + 1)}
                >
                  <ArrowDown size={15} />
                </IconButton>
              </li>
            );
          })}
        </ol>
      </div>
    </GlassCard>
  );
}
