'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Segmented } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/page-header';
import { GraphView } from '@/components/projects/graph-view';
import { NotesWorkspace } from '@/components/projects/notes-workspace';

type View = 'notes' | 'graph';

function Brainstorming() {
  const params = useSearchParams();
  const [view, setView] = useState<View>(params.get('view') === 'graph' ? 'graph' : 'notes');
  const [selectedId, setSelectedId] = useState<string | null>(params.get('note'));

  const openNote = (id: string | null) => {
    setSelectedId(id);
    if (id) setView('notes');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Projetos"
        subtitle="Notas e Grafo"
        action={
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'notes', label: 'Notas' },
              { value: 'graph', label: 'Grafo' },
            ]}
          />
        }
      />
      {view === 'notes' ? (
        <NotesWorkspace selectedId={selectedId} onSelect={openNote} />
      ) : (
        <GraphView onOpenNote={openNote} />
      )}
    </div>
  );
}

export default function BrainstormingPage() {
  return (
    <Suspense>
      <Brainstorming />
    </Suspense>
  );
}
