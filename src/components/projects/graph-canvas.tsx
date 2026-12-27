'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D, {
  type ForceGraphMethods,
  type GraphData,
  type LinkObject,
  type NodeObject,
} from 'react-force-graph-2d';
import type { GraphDTO, GraphNodeDTO } from '@/types/projects';

type GNode = NodeObject<GraphNodeDTO>;
type GLink = LinkObject<GraphNodeDTO, { kind: string }>;

export interface GraphFocus {
  id: string;
  tick: number;
}

const MAX_FIT_ZOOM = 2.2;

const idOf = (end: GLink['source']) => (typeof end === 'object' && end ? String(end.id) : String(end));

function radiusOf(node: GraphNodeDTO) {
  if (node.type === 'project') return 8 + Math.sqrt(node.degree) * 1.3;
  if (node.type === 'note') return 3.2 + Math.sqrt(node.degree) * 1.5;
  if (node.type === 'card') return 2.6;
  return 3;
}

function buildData(data: GraphDTO): GraphData<GraphNodeDTO, { kind: string }> {
  return {
    nodes: data.nodes.map((node) => ({ ...node })),
    links: data.edges.map((edge) => ({ ...edge })),
  };
}

export default function GraphCanvas({
  data,
  selectedId,
  matchIds,
  focus,
  onSelect,
  onOpen,
}: {
  data: GraphDTO;
  selectedId: string | null;
  matchIds: Set<string>;
  focus: GraphFocus | null;
  onSelect: (node: GraphNodeDTO | null) => void;
  onOpen: (node: GraphNodeDTO) => void;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const graph = useRef<ForceGraphMethods<GNode, GLink> | undefined>(undefined);
  const lastClick = useRef({ id: '', time: 0 });
  const userMoved = useRef(false);
  const cache = useRef<{ signature: string; value: GraphData<GraphNodeDTO, { kind: string }> } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hover, setHover] = useState<string | null>(null);

  const signature = useMemo(
    () =>
      JSON.stringify([
        data.nodes.map((node) => [node.id, node.label, node.color, node.degree]),
        data.edges.map((edge) => [edge.source, edge.target]),
      ]),
    [data],
  );

  const graphData = useMemo(() => {
    if (cache.current?.signature !== signature) {
      cache.current = { signature, value: buildData(data) };
      userMoved.current = false;
    }
    return cache.current.value;
  }, [data, signature]);

  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const edge of data.edges) {
      if (!map.has(edge.source)) map.set(edge.source, new Set());
      if (!map.has(edge.target)) map.set(edge.target, new Set());
      map.get(edge.source)!.add(edge.target);
      map.get(edge.target)!.add(edge.source);
    }
    return map;
  }, [data]);

  const activeId = hover ?? selectedId;
  const lit = useMemo(() => {
    if (!activeId) return null;
    return new Set([activeId, ...(adjacency.get(activeId) ?? [])]);
  }, [activeId, adjacency]);

  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: Math.floor(entry.contentRect.width), height: Math.floor(entry.contentRect.height) }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fit = useCallback(() => {
    const instance = graph.current;
    if (!instance || userMoved.current) return;
    instance.zoomToFit(400, 50);
    setTimeout(() => {
      const current = graph.current;
      if (current && !userMoved.current && current.zoom() > MAX_FIT_ZOOM) current.zoom(MAX_FIT_ZOOM, 300);
    }, 450);
  }, []);

  useEffect(() => {
    const instance = graph.current;
    if (!instance || size.width === 0) return;
    instance.d3Force('charge')?.strength(-48);
    instance.d3Force('link')?.distance((link: GLink) => (link.kind === 'member' ? 24 : 46));
    instance.d3ReheatSimulation();
    const timer = setTimeout(fit, 2200);
    return () => clearTimeout(timer);
  }, [graphData, size.width, fit]);

  useEffect(() => {
    if (!focus) return;
    const node = graphData.nodes.find((item) => item.id === focus.id) as GNode | undefined;
    if (!node || node.x === undefined || node.y === undefined) return;
    graph.current?.centerAt(node.x, node.y, 600);
    graph.current?.zoom(3, 600);
  }, [focus, graphData]);

  const paintNode = useCallback(
    (raw: NodeObject, ctx: CanvasRenderingContext2D, scale: number) => {
      const node = raw as GNode;
      if (node.x === undefined || node.y === undefined) return;
      const dim = lit !== null && !lit.has(node.id);
      const radius = radiusOf(node);
      const selected = node.id === selectedId;
      ctx.globalAlpha = dim ? 0.12 : 1;

      if (node.type === 'project') {
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius + 4, 0, 2 * Math.PI);
        ctx.fillStyle = `${node.color}33`;
        ctx.fill();
      }
      ctx.beginPath();
      if (node.type === 'card') {
        ctx.rect(node.x - radius, node.y - radius, radius * 2, radius * 2);
      } else {
        ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);
      }
      if (node.type === 'ghost') {
        ctx.setLineDash([2, 2]);
        ctx.strokeStyle = '#9CA3AF';
        ctx.lineWidth = 1 / scale;
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = node.type === 'note' ? `${node.color}E6` : node.color;
        ctx.fill();
      }
      if (selected || matchIds.has(node.id)) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius + 3, 0, 2 * Math.PI);
        ctx.strokeStyle = selected ? '#FFFFFF' : '#FBBF24';
        ctx.lineWidth = 1.6 / scale;
        ctx.stroke();
      }

      const showLabel =
        node.type === 'project' ||
        selected ||
        node.id === hover ||
        (lit?.has(node.id) ?? false) ||
        scale > 1.5 ||
        (node.degree >= 4 && scale > 0.9);
      if (showLabel) {
        const fontSize = 12 / Math.max(scale, 0.6);
        ctx.font = `${node.type === 'project' ? 600 : 400} ${fontSize}px Inter, ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = dim ? 'rgba(229,231,235,0.25)' : 'rgba(229,231,235,0.92)';
        const label = node.label.length > 28 ? `${node.label.slice(0, 27)}…` : node.label;
        ctx.fillText(label, node.x, node.y + radius + 3);
      }
      ctx.globalAlpha = 1;
    },
    [lit, selectedId, hover, matchIds],
  );

  const paintPointer = useCallback((raw: NodeObject, color: string, ctx: CanvasRenderingContext2D) => {
    const node = raw as GNode;
    if (node.x === undefined || node.y === undefined) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(node.x, node.y, radiusOf(node) + 3, 0, 2 * Math.PI);
    ctx.fill();
  }, []);

  const linkColor = useCallback(
    (link: GLink) => {
      if (!activeId) return 'rgba(255,255,255,0.14)';
      const touches = idOf(link.source) === activeId || idOf(link.target) === activeId;
      return touches ? 'rgba(147,197,253,0.75)' : 'rgba(255,255,255,0.04)';
    },
    [activeId],
  );

  return (
    <div
      ref={wrapper}
      className="absolute inset-0"
      onWheel={() => (userMoved.current = true)}
      onPointerDown={() => (userMoved.current = true)}
    >
      {size.width > 0 && (
        <ForceGraph2D<GraphNodeDTO, { kind: string }>
          ref={graph}
          width={size.width}
          height={size.height}
          graphData={graphData}
          backgroundColor="rgba(0,0,0,0)"
          nodeRelSize={4}
          nodeCanvasObjectMode={() => 'replace'}
          nodeCanvasObject={paintNode}
          nodePointerAreaPaint={paintPointer}
          nodeLabel={() => ''}
          linkColor={linkColor}
          linkWidth={1}
          d3VelocityDecay={0.32}
          cooldownTicks={140}
          onEngineStop={fit}
          onNodeHover={(node) => {
            setHover(node ? String(node.id) : null);
            if (wrapper.current) wrapper.current.style.cursor = node ? 'pointer' : 'default';
          }}
          onNodeClick={(node) => {
            const now = Date.now();
            const target = node as GNode;
            if (lastClick.current.id === target.id && now - lastClick.current.time < 350) {
              lastClick.current = { id: '', time: 0 };
              onOpen(target);
              return;
            }
            lastClick.current = { id: String(target.id), time: now };
            onSelect(target);
          }}
          onBackgroundClick={() => onSelect(null)}
        />
      )}
    </div>
  );
}
