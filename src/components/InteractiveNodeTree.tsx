import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ZoomIn, ZoomOut, Maximize2, Minimize2, Filter, Expand, ListOrdered } from 'lucide-react';
import { GameLanguage, ResolvedLevelingPathEntry, ResolvedTreeGraph, ResolvedTreeGraphNode } from '../types/maxroll';
import { tr } from '../i18n/ui';

interface InteractiveNodeTreeProps {
  graph: ResolvedTreeGraph;
  height?: number;
  defaultAllocatedOnly?: boolean;
  title?: string;
  selectorsBar?: React.ReactNode;
  fullscreenSelectorsBar?: React.ReactNode;
  selectorsBarFullscreenOnly?: boolean;
  lang?: GameLanguage;
}

interface HoveredTreeNode {
  node: ResolvedTreeGraphNode;
  clientX: number;
  clientY: number;
}

// Exact Maxroll/Blizzard coordinate projection onto the 2560x5120 bg-<class>.webp canvas
const SKILL_CANVAS_W = 2560;
const SKILL_CANVAS_H = 5120;
const BLIZZ_SCALE_X = 0.1299629623;
const BLIZZ_SCALE_Y = 0.2437424455;
const BLIZZ_OFFSET_X = 1277.46;
const BLIZZ_OFFSET_Y = 2558.42;

function getKindMeta(lang: GameLanguage): Record<ResolvedTreeGraphNode['kind'], { label: string; color: string }> {
  return {
    root: { label: tr(lang, 'Núcleo', 'Cluster'), color: '#dfc084' },
    active: { label: tr(lang, 'Habilidad Activa', 'Active Skill'), color: '#d98245' },
    upgrade: { label: tr(lang, 'Mejora / Modificador', 'Upgrade / Modifier'), color: '#c6a15b' },
    passive: { label: tr(lang, 'Habilidad Pasiva', 'Passive Skill'), color: '#5b8fb9' },
  };
}

const CLASS_BG_URLS: Record<string, string> = {
  barbarian: 'https://assets-ng.maxroll.gg/d4-tools/static/media/bg-barbarian.84d5d99b.webp',
  druid: 'https://assets-ng.maxroll.gg/d4-tools/static/media/bg-druid.398ff31a.webp',
  necromancer: 'https://assets-ng.maxroll.gg/d4-tools/static/media/bg-necromancer.dbf5f90b.webp',
  paladin: 'https://assets-ng.maxroll.gg/d4-tools/static/media/bg-paladin.068c82b8.webp',
  rogue: 'https://assets-ng.maxroll.gg/d4-tools/static/media/bg-rogue.7467680f.webp',
  sorcerer: 'https://assets-ng.maxroll.gg/d4-tools/static/media/bg-sorcerer.0edde011.webp',
  spiritborn: 'https://assets-ng.maxroll.gg/d4-tools/static/media/bg-spiritborn.e5cc383f.webp',
  warlock: 'https://assets-ng.maxroll.gg/d4-tools/static/media/bg-warlock.58c6a647.webp',
};

function resolveNodeMaxRanks(
  kind: ResolvedTreeGraphNode['kind'],
  ranks: number,
  maxRanks?: number
): number | undefined {
  if (kind === 'upgrade') return Math.max(1, ranks);
  return maxRanks;
}

function getTreeNodeClass(node: ResolvedTreeGraphNode, theme: 'skill' | 'mercenary' | 'warplan'): string {
  const isActive = node.ranks > 0;
  const parts = ['d4orig-tree-node'];
  if (isActive) parts.push('d4orig-active');

  if (node.nodeStyle) {
    parts.push(`d4orig-${node.nodeStyle}`);
    return parts.join(' ');
  }

  if (theme === 'mercenary') {
    if (node.kind === 'root') parts.push('d4orig-merc-root');
    else if (node.kind === 'active') parts.push('d4orig-merc-skill');
    else parts.push('d4orig-merc-passive');
  } else if (theme === 'warplan') {
    if (node.kind === 'root') parts.push('d4orig-root');
    else if (node.kind === 'upgrade') parts.push('d4orig-war-choice');
    else parts.push('d4orig-war');
  } else {
    if (node.kind === 'root') parts.push('d4orig-root-v2');
    else if (node.kind === 'active') parts.push('d4orig-skill-v2');
    else if (node.kind === 'upgrade') parts.push('d4orig-mod');
    else parts.push('d4orig-passive');
  }
  return parts.join(' ');
}

function formatOrderBadge(orders?: number[]): string {
  if (!orders || orders.length === 0) return '';
  if (orders.length === 1) return `#${orders[0]}`;
  const first = orders[0];
  const last = orders[orders.length - 1];
  const isContiguous = last - first + 1 === orders.length;
  return isContiguous ? `#${first}-${last}` : `#${first}+`;
}

interface GroupedLevelingStep {
  key: string;
  startStep: number;
  endStep: number;
  levelRange: string;
  nodeKey: string;
  name: string;
  kind: 'active' | 'upgrade' | 'passive';
  startRank: number;
  endRank: number;
  maxRanks?: number;
  iconUrl: string | null;
}

function groupLevelingPath(entries: ResolvedLevelingPathEntry[]): GroupedLevelingStep[] {
  const groups: GroupedLevelingStep[] = [];
  for (const e of entries) {
    const prev = groups[groups.length - 1];
    if (prev && prev.nodeKey === e.nodeKey && prev.endStep + 1 === e.stepNumber) {
      prev.endStep = e.stepNumber;
      prev.endRank = e.rankAtStep;
      const startNum = prev.levelRange.split('–')[0];
      prev.levelRange = `${startNum}–${e.levelLabel.replace(/^(?:Nv\.|Lv\.|Renombre|Renown)\s*/i, '')}`;
    } else {
      groups.push({
        key: `${e.stepNumber}-${e.nodeKey}`,
        startStep: e.stepNumber,
        endStep: e.stepNumber,
        levelRange: e.levelLabel,
        nodeKey: e.nodeKey,
        name: e.name,
        kind: e.kind,
        startRank: e.rankAtStep,
        endRank: e.rankAtStep,
        maxRanks: e.maxRanks,
        iconUrl: e.iconUrl,
      });
    }
  }
  return groups;
}

const TreeGraphScene: React.FC<{
  nodes: ResolvedTreeGraphNode[];
  edges: { pathD: string; active: boolean; isSpine?: boolean }[];
  theme: 'skill' | 'mercenary' | 'warplan';
  classBgUrl?: string;
  svgBounds: { minX: number; minY: number; width: number; height: number };
  showOrderBadges: boolean;
  focusedNodeKey: string | null;
  onHoverNode: (info: HoveredTreeNode | null) => void;
  onPinNode: (info: HoveredTreeNode) => void;
}> = React.memo(({ nodes, edges, theme, classBgUrl, svgBounds, showOrderBadges, focusedNodeKey, onHoverNode, onPinNode }) => {
  return (
    <>
      {/* Original 2560x5120 Blizzard Skill Tree artwork positioned INSIDE transform layer for 1:1 node alignment */}
      {theme === 'skill' && classBgUrl && (
        <div
          className="d4orig-skill-backdrop-plate"
          style={{
            width: SKILL_CANVAS_W,
            height: SKILL_CANVAS_H,
            backgroundImage: `url(${classBgUrl})`,
          }}
        />
      )}

      <svg
        className="d4orig-tree-edges-svg"
        style={{
          left: svgBounds.minX,
          top: svgBounds.minY,
          width: svgBounds.width,
          height: svgBounds.height,
        }}
        viewBox={`${svgBounds.minX} ${svgBounds.minY} ${svgBounds.width} ${svgBounds.height}`}
      >
        {edges.map((e, idx) => (
          <path
            key={idx}
            d={e.pathD}
            fill="none"
            stroke={e.active ? '#9e2a2b' : '#3a3448'}
            strokeWidth={e.isSpine ? (e.active ? 14 : 6) : e.active ? 9 : 4}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={e.active ? 0.95 : e.isSpine ? 0.45 : 0.58}
          />
        ))}
        {edges
          .filter((e) => e.active)
          .map((e, idx) => (
            <path
              key={`glow-${idx}`}
              d={e.pathD}
              fill="none"
              stroke={e.isSpine ? '#d96b6b' : '#c94a4a'}
              strokeWidth={e.isSpine ? 5 : 3}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.92}
            />
          ))}
      </svg>

      {nodes.map((node) => {
        const isJoint = node.nodeStyle === 'joint';
        const isActive = node.ranks > 0;
        const isFocused = focusedNodeKey === node.key;
        const orderLabel = showOrderBadges && !isJoint && isActive && node.kind !== 'root' ? formatOrderBadge(node.orderNumbers) : '';
        const handleEnter = (ev: React.MouseEvent) => {
          if (isJoint || !node.name) return;
          onHoverNode({ node, clientX: ev.clientX, clientY: ev.clientY });
        };
        const handleMove = (ev: React.MouseEvent) => {
          if (isJoint || !node.name) return;
          onHoverNode({ node, clientX: ev.clientX, clientY: ev.clientY });
        };
        const handleLeave = () => onHoverNode(null);
        const handleClick = (ev: React.MouseEvent) => {
          if (isJoint || !node.name) return;
          ev.stopPropagation();
          onPinNode({ node, clientX: ev.clientX, clientY: ev.clientY });
        };

        return (
          <div
            key={node.key}
            className={`${getTreeNodeClass(node, theme)}${isFocused ? ' d4orig-focused-node' : ''}`}
            style={{ left: node.x, top: node.y }}
            onMouseEnter={handleEnter}
            onMouseMove={handleMove}
            onMouseLeave={handleLeave}
            onClick={handleClick}
          >
            {!isJoint && (
              node.iconUrl ? (
                <div
                  className="d4orig-tree-icon"
                  style={{ backgroundImage: `url(${node.iconUrl})` }}
                />
              ) : node.kind !== 'root' ? (
                <div className="d4orig-tree-icon d4orig-tree-fallback">
                  {node.name.slice(0, 3).toUpperCase()}
                </div>
              ) : null
            )}

            {orderLabel && <div className="d4orig-order-badge">{orderLabel}</div>}

            {!isJoint && node.nodeStyle === 'root-v2' && node.name && (
              <div className="d4orig-root-label">{node.name}</div>
            )}

            {!isJoint && node.ranks > 0 && node.kind !== 'root' && (() => {
              const effMax = resolveNodeMaxRanks(node.kind, node.ranks, node.maxRanks);
              return (
                <div className="d4orig-tree-rank">
                  {effMax ? `${node.ranks}/${effMax}` : `${node.ranks}`}
                </div>
              );
            })()}

            {!isJoint && isActive && theme !== 'skill' && node.name && (
              <div className="d4orig-tree-label">
                {node.name.length > 24 ? `${node.name.slice(0, 22)}…` : node.name}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
});

export const InteractiveNodeTree: React.FC<InteractiveNodeTreeProps> = ({
  graph,
  height = 560,
  defaultAllocatedOnly = false,
  title,
  selectorsBar,
  fullscreenSelectorsBar,
  selectorsBarFullscreenOnly = false,
  lang = 'eses',
}) => {
  const kindMeta = useMemo(() => getKindMeta(lang), [lang]);
  const isTouchDevice =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth <= 768);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [allocatedOnly, setAllocatedOnly] = useState(defaultAllocatedOnly);
  const [showLevelingPath, setShowLevelingPath] = useState(false);
  const [focusedNodeKey, setFocusedNodeKey] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.45 });
  const transformRef = useRef(transform);
  transformRef.current = transform;
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);
  const dragOriginRef = useRef({ mx: 0, my: 0, tx: 0, ty: 0, moved: false });
  const [hovered, setHovered] = useState<HoveredTreeNode | null>(null);
  const [pinned, setPinned] = useState<HoveredTreeNode | null>(null);

  const theme: 'skill' | 'mercenary' | 'warplan' = graph.theme || 'skill';
  const levelingEntries = graph.levelingPath || [];
  const groupedLevelingSteps = useMemo(() => groupLevelingPath(levelingEntries), [levelingEntries]);
  const hasLevelingPath = theme === 'skill' && groupedLevelingSteps.length > 0;
  const classBgUrl =
    theme === 'skill' && graph.classSlug && CLASS_BG_URLS[graph.classSlug]
      ? CLASS_BG_URLS[graph.classSlug]
      : undefined;

  const { scaledNodes, scaledEdges, bounds, allocatedBounds, svgBounds } = useMemo(() => {
    const rawNodes = graph.nodes;
    if (rawNodes.length === 0) {
      const empty = { minX: 0, minY: 0, width: 600, height: 400 };
      return {
        scaledNodes: [] as ResolvedTreeGraphNode[],
        scaledEdges: [] as { pathD: string; active: boolean; isSpine?: boolean }[],
        bounds: empty,
        allocatedBounds: empty,
        svgBounds: empty,
      };
    }

    const projectX = (rawX: number) => Math.round((rawX * BLIZZ_SCALE_X + BLIZZ_OFFSET_X) * 10) / 10;
    const projectY = (rawY: number) => Math.round((rawY * BLIZZ_SCALE_Y + BLIZZ_OFFSET_Y) * 10) / 10;

    const byKey = new Map<string, ResolvedTreeGraphNode>();
    const allNodes: ResolvedTreeGraphNode[] = rawNodes.map((n) => {
      const sn: ResolvedTreeGraphNode = {
        ...n,
        x: projectX(n.x),
        y: projectY(n.y),
      };
      byKey.set(sn.key, sn);
      return sn;
    });

    const visibleKeys = new Set<string>();
    if (allocatedOnly) {
      for (const n of allNodes) {
        if (n.ranks > 0 || (n.kind === 'root' && n.nodeStyle !== 'joint')) visibleKeys.add(n.key);
      }
      for (const e of graph.edges) {
        if (e.active) {
          visibleKeys.add(e.from);
          visibleKeys.add(e.to);
        }
      }
    } else {
      for (const n of allNodes) visibleKeys.add(n.key);
    }

    const filteredNodes = allNodes.filter((n) => visibleKeys.has(n.key));
    const filteredEdges: { pathD: string; active: boolean; isSpine?: boolean }[] = [];

    for (const e of graph.edges) {
      if (!visibleKeys.has(e.from) || !visibleKeys.has(e.to)) continue;
      const a = byKey.get(e.from);
      const b = byKey.get(e.to);
      if (!a || !b) continue;
      let d = `M ${a.x} ${a.y}`;
      if (e.corners && e.corners.length > 0) {
        for (const c of e.corners) {
          d += ` L ${projectX(c.x)} ${projectY(c.y)}`;
        }
      }
      d += ` L ${b.x} ${b.y}`;
      filteredEdges.push({ pathD: d, active: e.active, isSpine: e.isSpine });
    }

    const computeBox = (list: ResolvedTreeGraphNode[]) => {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const n of list) {
        minX = Math.min(minX, n.x - 130);
        minY = Math.min(minY, n.y - 130);
        maxX = Math.max(maxX, n.x + 130);
        maxY = Math.max(maxY, n.y + 150);
      }
      if (!Number.isFinite(minX)) return { minX: 0, minY: 0, width: 600, height: 400 };
      return { minX, minY, width: Math.max(300, maxX - minX), height: Math.max(240, maxY - minY) };
    };

    const allocOnly = filteredNodes.filter((n) => n.ranks > 0 && n.nodeStyle !== 'joint');
    const fullBox = computeBox(filteredNodes);
    const svgBox =
      theme === 'skill'
        ? { minX: 0, minY: 0, width: SKILL_CANVAS_W, height: SKILL_CANVAS_H }
        : fullBox;

    return {
      scaledNodes: filteredNodes,
      scaledEdges: filteredEdges,
      bounds: fullBox,
      allocatedBounds: computeBox(allocOnly.length > 0 ? allocOnly : filteredNodes),
      svgBounds: svgBox,
    };
  }, [graph, allocatedOnly, theme]);

  const fitBox = useCallback((box: { minX: number; minY: number; width: number; height: number }) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 28;
    const scaleX = (rect.width - pad * 2) / Math.max(1, box.width);
    const scaleY = (rect.height - pad * 2) / Math.max(1, box.height);
    const scale = Math.max(0.18, Math.min(1.25, Math.min(scaleX, scaleY)));
    const cx = box.minX + box.width / 2;
    const cy = box.minY + box.height / 2;
    setTransform({
      scale,
      x: rect.width / 2 - cx * scale,
      y: rect.height / 2 - cy * scale,
    });
  }, []);

  // Fit the full 2560px official gothic canvas edge-to-edge across the viewport width (1:1 aspect ratio), anchored at TOP
  const fitSkillTop = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return;
    const scale = Math.max(0.42, Math.min(1.45, rect.width / SKILL_CANVAS_W));
    const cx = SKILL_CANVAS_W / 2;
    const topY = bounds.minY;
    setTransform({
      scale,
      x: rect.width / 2 - cx * scale,
      y: 22 - topY * scale,
    });
  }, [bounds]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      if (theme === 'skill' && !allocatedOnly) {
        fitSkillTop();
      } else {
        fitBox(bounds);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [fitBox, fitSkillTop, bounds, graph.id, theme, allocatedOnly, isFullscreen]);

  // Close fullscreen on Escape key
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
        setHovered(null);
        setPinned(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  // Native non-passive wheel listener so zooming NEVER scrolls the main app page!
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      setTransform((prev) => {
        const nextScale = Math.max(0.15, Math.min(2.0, prev.scale * factor));
        const ratio = nextScale / prev.scale;
        return {
          scale: nextScale,
          x: mx - (mx - prev.x) * ratio,
          y: my - (my - prev.y) * ratio,
        };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [isFullscreen]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    draggingRef.current = true;
    setDragging(true);
    setHovered(null);
    setPinned(null);
    dragOriginRef.current = {
      mx: e.clientX,
      my: e.clientY,
      tx: transformRef.current.x,
      ty: transformRef.current.y,
      moved: false,
    };
  };

  // Track mouse pan on window so dragging NEVER breaks when the cursor leaves the non-fullscreen viewport
  useEffect(() => {
    if (!dragging) return;
    const onWinMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - dragOriginRef.current.mx;
      const dy = e.clientY - dragOriginRef.current.my;
      if (!dragOriginRef.current.moved && Math.hypot(dx, dy) > 4) {
        dragOriginRef.current.moved = true;
      }
      setTransform((prev) => ({
        ...prev,
        x: dragOriginRef.current.tx + dx,
        y: dragOriginRef.current.ty + dy,
      }));
    };
    const onWinMouseUp = () => {
      draggingRef.current = false;
      setDragging(false);
    };
    window.addEventListener('mousemove', onWinMouseMove);
    window.addEventListener('mouseup', onWinMouseUp);
    window.addEventListener('blur', onWinMouseUp);
    return () => {
      window.removeEventListener('mousemove', onWinMouseMove);
      window.removeEventListener('mouseup', onWinMouseUp);
      window.removeEventListener('blur', onWinMouseUp);
    };
  }, [dragging]);

  const handleSafeHover = useCallback((info: HoveredTreeNode | null) => {
    if (draggingRef.current) return;
    setHovered(info);
  }, []);

  const handleSafePin = useCallback((info: HoveredTreeNode) => {
    if (dragOriginRef.current.moved) return;
    setPinned(info);
  }, []);

  const focusNode = useCallback(
    (nodeKey: string) => {
      const target = scaledNodes.find((n) => n.key === nodeKey);
      const el = containerRef.current;
      if (!target || !el) return;
      const rect = el.getBoundingClientRect();
      const targetScale = Math.max(0.55, Math.min(1.05, transformRef.current.scale < 0.55 ? 0.68 : transformRef.current.scale));
      setTransform({
        scale: targetScale,
        x: rect.width / 2 - target.x * targetScale,
        y: rect.height / 2 - target.y * targetScale,
      });
      setFocusedNodeKey(nodeKey);
    },
    [scaledNodes]
  );

  const pinchRef = useRef<{ dist: number; cx: number; cy: number; scale: number; tx: number; ty: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      draggingRef.current = true;
      setDragging(true);
      dragOriginRef.current = {
        mx: t.clientX,
        my: t.clientY,
        tx: transformRef.current.x,
        ty: transformRef.current.y,
        moved: false,
      };
      pinchRef.current = null;
    } else if (e.touches.length === 2) {
      draggingRef.current = false;
      setDragging(false);
      const [t0, t1] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      const rect = containerRef.current?.getBoundingClientRect();
      const cx = (t0.clientX + t1.clientX) / 2 - (rect?.left ?? 0);
      const cy = (t0.clientY + t1.clientY) / 2 - (rect?.top ?? 0);
      pinchRef.current = {
        dist: Math.max(1, dist),
        cx,
        cy,
        scale: transformRef.current.scale,
        tx: transformRef.current.x,
        ty: transformRef.current.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && draggingRef.current) {
      const t = e.touches[0];
      const dx = t.clientX - dragOriginRef.current.mx;
      const dy = t.clientY - dragOriginRef.current.my;
      if (!dragOriginRef.current.moved && Math.hypot(dx, dy) > 4) {
        dragOriginRef.current.moved = true;
      }
      setTransform((prev) => ({ ...prev, x: dragOriginRef.current.tx + dx, y: dragOriginRef.current.ty + dy }));
    } else if (e.touches.length === 2 && pinchRef.current) {
      const [t0, t1] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      const p = pinchRef.current;
      const nextScale = Math.max(0.15, Math.min(2.0, p.scale * (dist / p.dist)));
      const ratio = nextScale / p.scale;
      setTransform({
        scale: nextScale,
        x: p.cx - (p.cx - p.tx) * ratio,
        y: p.cy - (p.cy - p.ty) * ratio,
      });
    }
  };

  const handleTouchEnd = () => {
    draggingRef.current = false;
    setDragging(false);
    pinchRef.current = null;
  };

  const zoomStep = (mult: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    setTransform((prev) => {
      const nextScale = Math.max(0.15, Math.min(2.0, prev.scale * mult));
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        x: cx - (cx - prev.x) * ratio,
        y: cy - (cy - prev.y) * ratio,
      };
    });
  };

  const activeTooltip = hovered || pinned;
  const tooltipStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!activeTooltip) return undefined;
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
    const ttW = 340;
    const ttH = 260;
    const left =
      activeTooltip.clientX + 18 + ttW > winW
        ? Math.max(12, activeTooltip.clientX - ttW - 16)
        : Math.max(12, activeTooltip.clientX + 18);
    const top =
      activeTooltip.clientY + 14 + ttH > winH
        ? Math.max(12, winH - ttH - 14)
        : Math.max(12, activeTooltip.clientY + 14);
    return { left, top };
  }, [activeTooltip]);

  const toggleFullscreen = () => {
    setHovered(null);
    setPinned(null);
    setIsFullscreen((v) => !v);
  };

  const boardShell = (
    <div className={`interactive-board-shell ${isFullscreen ? 'is-fullscreen' : ''}`}>
      {isFullscreen ? (fullscreenSelectorsBar ?? selectorsBar) : (selectorsBar && !selectorsBarFullscreenOnly ? selectorsBar : null)}
      <div className="interactive-toolbar">
        <div className="interactive-focus-pills">
          {isFullscreen && (
            <span className="fullscreen-board-title">
              {title || graph.title || tr(lang, 'Tablero Interactivo', 'Interactive Board')}
            </span>
          )}
          <button
            className={`step-pill ${allocatedOnly ? 'active' : ''}`}
            onClick={() => setAllocatedOnly((v) => !v)}
          >
            <Filter size={12} />{' '}
            {allocatedOnly
              ? tr(lang, 'Mostrando solo asignados', 'Showing allocated only')
              : tr(lang, 'Ver solo asignados', 'Allocated only')}
          </button>
          {hasLevelingPath && (
            <button
              className={`step-pill leveling-path-toggle ${showLevelingPath ? 'active' : ''}`}
              onClick={() => {
                setShowLevelingPath((v) => {
                  if (v) setFocusedNodeKey(null);
                  return !v;
                });
              }}
            >
              <ListOrdered size={12} />{' '}
              {showLevelingPath
                ? tr(lang, 'Ocultar camino de leveo', 'Hide Leveling Path')
                : tr(lang, 'Mostrar camino de leveo', 'Show Leveling Path')}
            </button>
          )}
          <button className="step-pill" onClick={() => (theme === 'skill' ? fitSkillTop() : fitBox(allocatedBounds))}>
            {theme === 'skill'
              ? tr(lang, 'Ajustar al ancho (arriba)', 'Fit width (top)')
              : tr(lang, 'Centrar asignados', 'Center allocated')}
          </button>
          <button className="step-pill" onClick={() => fitBox(bounds)}>
            <Maximize2 size={12} /> {tr(lang, 'Ver árbol completo', 'Fit full tree')}
          </button>
        </div>

        <div className="interactive-toolbar-right">
          <div className="interactive-zoom-controls">
            <button
              className="btn btn-ghost"
              style={{ padding: '4px 8px' }}
              onClick={() => zoomStep(0.8)}
              title={tr(lang, 'Alejar', 'Zoom out')}
            >
              <ZoomOut size={14} />
            </button>
            <span className="zoom-readout">{Math.round(transform.scale * 100)}%</span>
            <button
              className="btn btn-ghost"
              style={{ padding: '4px 8px' }}
              onClick={() => zoomStep(1.25)}
              title={tr(lang, 'Acercar', 'Zoom in')}
            >
              <ZoomIn size={14} />
            </button>
          </div>

          <button
            className={`step-pill fullscreen-toggle-btn ${isFullscreen ? 'active' : ''}`}
            onClick={toggleFullscreen}
            title={
              isFullscreen
                ? isTouchDevice
                  ? tr(lang, 'Salir de pantalla completa', 'Exit fullscreen')
                  : tr(lang, 'Salir de pantalla completa (Esc)', 'Exit fullscreen (Esc)')
                : tr(lang, 'Ver a pantalla completa', 'View fullscreen')
            }
          >
            {isFullscreen ? (
              <>
                <Minimize2 size={13} />{' '}
                {isTouchDevice ? tr(lang, 'Salir', 'Exit') : tr(lang, 'Salir (Esc)', 'Exit (Esc)')}
              </>
            ) : (
              <>
                <Expand size={13} /> {tr(lang, 'Pantalla completa', 'Fullscreen')}
              </>
            )}
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className={`interactive-canvas-viewport d4orig-tree-viewport ${theme === 'skill' ? 'skill-canvas' : 'gothic-canvas'} ${dragging ? 'dragging' : ''}`}
        style={isFullscreen ? { touchAction: 'none' } : { height, touchAction: 'none' }}
        onMouseDown={handleMouseDown}
        onDragStart={(e) => e.preventDefault()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="d4orig-transform-layer"
          style={{
            transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
          }}
        >
          <TreeGraphScene
            nodes={scaledNodes}
            edges={scaledEdges}
            theme={theme}
            classBgUrl={classBgUrl}
            svgBounds={svgBounds}
            showOrderBadges={showLevelingPath}
            focusedNodeKey={focusedNodeKey}
            onHoverNode={handleSafeHover}
            onPinNode={handleSafePin}
          />
        </div>

        <div className="canvas-hint">
          {isTouchDevice ? (
            tr(
              lang,
              'Arrastra para mover · Pellizca para zoom · Toca un nodo para ver su descripción',
              'Drag to pan · Pinch to zoom · Tap any node for details'
            )
          ) : (
            <>
              {tr(
                lang,
                'Arrastra para mover · Rueda para zoom · Pasa el cursor sobre cualquier nodo para ver su descripción',
                'Drag to pan · Scroll to zoom · Hover any node to view its description'
              )}
              {isFullscreen ? tr(lang, ' · Pulsa Esc para salir', ' · Press Esc to exit') : ''}
            </>
          )}
        </div>
      </div>

      {hasLevelingPath && showLevelingPath && (
        <div className="leveling-path-panel">
          <div className="leveling-path-header">
            <span className="leveling-path-title">
              <ListOrdered size={13} />{' '}
              {tr(lang, 'Camino de leveo', 'Leveling Path')} ({levelingEntries.length}{' '}
              {tr(lang, 'puntos', 'points')})
            </span>
            <span className="leveling-path-hint">
              {tr(lang, 'Pulsa cualquier paso para centrarlo en el árbol', 'Tap any step to focus it on the tree')}
            </span>
          </div>
          <div className="leveling-path-strip">
            {groupedLevelingSteps.map((st) => (
              <button
                key={st.key}
                type="button"
                className={`leveling-path-chip kind-${st.kind} ${focusedNodeKey === st.nodeKey ? 'active' : ''}`}
                onClick={() => focusNode(st.nodeKey)}
                title={`${st.levelRange} · ${st.name}`}
              >
                <span className="lp-level-tag">{st.levelRange}</span>
                {st.iconUrl && <img src={st.iconUrl} alt={st.name} className="lp-icon" loading="lazy" />}
                <span className="lp-name">{st.name}</span>
                <span className="lp-rank">
                  {st.startRank === st.endRank ? `${st.endRank}` : `${st.startRank}→${st.endRank}`}
                  {(() => {
                    const effMax = resolveNodeMaxRanks(st.kind, st.endRank, st.maxRanks);
                    return effMax ? `/${effMax}` : '';
                  })()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {isFullscreen ? createPortal(boardShell, document.body) : boardShell}

      {activeTooltip &&
        tooltipStyle &&
        createPortal(
          <div className="d4-floating-tooltip d4orig-tooltip" style={tooltipStyle}>
            <div className="d4-tt-header">
              {activeTooltip.node.iconUrl && (
                <img src={activeTooltip.node.iconUrl} alt={activeTooltip.node.name} className="d4-tt-icon" />
              )}
              <div>
                <div
                  className="d4-tt-rarity"
                  style={{ color: kindMeta[activeTooltip.node.kind]?.color }}
                >
                  {kindMeta[activeTooltip.node.kind]?.label}
                  {activeTooltip.node.category ? ` · ${activeTooltip.node.category}` : ''}
                </div>
                <div className="d4-tt-title">
                  {activeTooltip.node.name}
                  {activeTooltip.node.ranks > 0 && activeTooltip.node.kind !== 'root' && (() => {
                    const effMax = resolveNodeMaxRanks(
                      activeTooltip.node.kind,
                      activeTooltip.node.ranks,
                      activeTooltip.node.maxRanks
                    );
                    return (
                      <span className="rank-badge">
                        {activeTooltip.node.ranks}
                        {effMax ? `/${effMax}` : ''}
                      </span>
                    );
                  })()}
                </div>
              </div>
            </div>

            <div className={`d4-tt-status ${activeTooltip.node.ranks > 0 ? 'active' : ''}`}>
              {activeTooltip.node.ranks > 0 || activeTooltip.node.kind === 'root'
                ? tr(lang, '● Asignado en esta build', '● Allocated in this build')
                : tr(lang, '○ No asignado', '○ Not allocated')}
            </div>

            {activeTooltip.node.description && (
              <div className="d4-tt-desc">{activeTooltip.node.description}</div>
            )}
          </div>,
          document.body
        )}
    </>
  );
};
