import DOMPurify from 'dompurify';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Palette,
  RotateCcw,
  Type as TypeIcon,
  Wand2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { CONCEPT_TEMPLATES } from '../data/studioData';
import type { SvgLayerItem, SvgTextNode } from '../types';

const LUXURY_SWATCHES = [
  { name: 'Champagne', hex: '#D4AF6A' },
  { name: 'Ivory', hex: '#F4F2EE' },
  { name: 'Walnut', hex: '#8C6D46' },
  { name: 'Travertine', hex: '#C7B299' },
  { name: 'Graphite', hex: '#34343E' },
  { name: 'Obsidian', hex: '#121216' },
];

export function ConceptStudio() {
  const [prompt, setPrompt] = useState(
    'Open-concept modern luxury living room and marble kitchen island with acoustic walnut wall, pendant lighting, and terrace glazing',
  );
  const [roomType, setRoomType] = useState('Living & Dining Residence');
  const [drawingMode, setDrawingMode] = useState('Architectural Floor Plan');
  const [thinkingDepth, setThinkingDepth] = useState<'MEDIUM' | 'HIGH'>('MEDIUM');

  const [sanitizedSvg, setSanitizedSvg] = useState<string>(() =>
    DOMPurify.sanitize(CONCEPT_TEMPLATES[0].svg, { USE_PROFILES: { svg: true } }),
  );
  const [previewPngUrl, setPreviewPngUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'svg' | 'preview'>('svg');

  const [layers, setLayers] = useState<SvgLayerItem[]>([]);
  const [textNodes, setTextNodes] = useState<SvgTextNode[]>([]);
  const [selectedLayerIndex, setSelectedLayerIndex] = useState<number | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const syncInspectorFromDom = useCallback(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const svgEl = host.querySelector('svg');
    if (!svgEl) return;

    svgEl.setAttribute('class', 'w-full h-full max-h-[560px]');
    if (!svgEl.getAttribute('viewBox')) {
      const w = svgEl.getAttribute('width') || '900';
      const h = svgEl.getAttribute('height') || '560';
      svgEl.setAttribute('viewBox', `0 0 ${parseFloat(w) || 900} ${parseFloat(h) || 560}`);
    }

    const directGroups = Array.from(svgEl.children).filter(
      (el): el is SVGGElement => el.tagName.toLowerCase() === 'g',
    );
    const groupList =
      directGroups.length > 0
        ? directGroups
        : Array.from(svgEl.querySelectorAll('g')).slice(0, 14);

    const parsedLayers: SvgLayerItem[] = groupList.map((g, idx) => {
      const label =
        g.getAttribute('data-layer-name') ||
        g.getAttribute('id') ||
        `Layer ${String(idx + 1).padStart(2, '0')}`;
      const visible = g.style.display !== 'none' && g.getAttribute('visibility') !== 'hidden';
      return {
        index: idx,
        id: g.getAttribute('id') || `svg-layer-${idx}`,
        label,
        visible,
        fillOverride: g.getAttribute('data-fill-override') || '',
        strokeOverride: g.getAttribute('data-stroke-override') || '',
      };
    });

    const parsedTexts: SvgTextNode[] = Array.from(svgEl.querySelectorAll('text')).map(
      (txt, idx) => ({
        index: idx,
        id: txt.getAttribute('id') || `txt-${idx}`,
        content: txt.textContent ?? '',
      }),
    );

    setLayers(parsedLayers);
    setTextNodes(parsedTexts);
    if (parsedLayers.length > 0) {
      setSelectedLayerIndex((prev) =>
        prev !== null && prev < parsedLayers.length ? prev : 0,
      );
    }
  }, []);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    host.innerHTML = sanitizedSvg;
    syncInspectorFromDom();
  }, [sanitizedSvg, syncInspectorFromDom]);

  const getActiveGroups = (): SVGGElement[] => {
    const svgEl = canvasHostRef.current?.querySelector('svg');
    if (!svgEl) return [];
    const directGroups = Array.from(svgEl.children).filter(
      (el): el is SVGGElement => el.tagName.toLowerCase() === 'g',
    );
    return directGroups.length > 0
      ? directGroups
      : Array.from(svgEl.querySelectorAll('g')).slice(0, 14);
  };

  const handleToggleLayer = (layerIdx: number) => {
    const groups = getActiveGroups();
    const target = groups[layerIdx];
    if (!target) return;
    const isCurrentlyVisible =
      target.style.display !== 'none' && target.getAttribute('visibility') !== 'hidden';
    if (isCurrentlyVisible) {
      target.style.display = 'none';
    } else {
      target.style.display = '';
      target.removeAttribute('visibility');
    }
    syncInspectorFromDom();
  };

  const handleMoveLayer = (layerIdx: number, direction: 'up' | 'down') => {
    const svgEl = canvasHostRef.current?.querySelector('svg');
    const groups = getActiveGroups();
    const target = groups[layerIdx];
    if (!svgEl || !target) return;

    const siblingIdx = direction === 'up' ? layerIdx + 1 : layerIdx - 1;
    const sibling = groups[siblingIdx];
    if (!sibling || target.parentNode !== sibling.parentNode) return;

    const parent = target.parentNode;
    if (!parent) return;

    if (direction === 'up') {
      parent.insertBefore(sibling, target);
    } else {
      parent.insertBefore(target, sibling);
    }
    setSelectedLayerIndex(siblingIdx);
    syncInspectorFromDom();
  };

  const handleRestyleLayer = (
    layerIdx: number,
    property: 'fill' | 'stroke',
    colorHex: string,
  ) => {
    const groups = getActiveGroups();
    const target = groups[layerIdx];
    if (!target) return;

    target.setAttribute(`data-${property}-override`, colorHex);
    const shapes = target.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line');
    shapes.forEach((shape) => {
      if (property === 'fill') {
        const currentFill = shape.getAttribute('fill');
        if (currentFill !== 'none') {
          shape.setAttribute('fill', colorHex);
        }
      } else {
        const currentStroke = shape.getAttribute('stroke');
        if (currentStroke && currentStroke !== 'none') {
          shape.setAttribute('stroke', colorHex);
        }
      }
    });
    syncInspectorFromDom();
  };

  const handleEditText = (textIdx: number, nextValue: string) => {
    const svgEl = canvasHostRef.current?.querySelector('svg');
    if (!svgEl) return;
    const textEls = svgEl.querySelectorAll('text');
    const target = textEls[textIdx];
    if (!target) return;
    target.textContent = nextValue;
    setTextNodes((prev) =>
      prev.map((item) => (item.index === textIdx ? { ...item, content: nextValue } : item)),
    );
  };

  const handleLoadTemplate = (templateId: string) => {
    const found = CONCEPT_TEMPLATES.find((t) => t.id === templateId);
    if (!found) return;
    setErrorMsg('');
    setStatusMsg(`Loaded architectural template: ${found.title}`);
    setPreviewPngUrl(null);
    setViewMode('svg');
    const clean = DOMPurify.sanitize(found.svg, { USE_PROFILES: { svg: true } });
    setSanitizedSvg(clean);
  };

  const handleGenerateLayers = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setIsGenerating(true);

    try {
      const response = await fetch('/api/studio/generate-layers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          roomType,
          drawingMode,
          thinkingDepth,
        }),
      });
      const data = (await response.json()) as {
        svg?: string;
        previewDataUrl?: string | null;
        error?: string;
      };

      if (!response.ok || !data.svg) {
        setErrorMsg(
          data.error ||
            'Nano Banana 3 SVG layering could not complete. Check your paid API key in Settings > Secrets.',
        );
        return;
      }

      const clean = DOMPurify.sanitize(data.svg, { USE_PROFILES: { svg: true } });
      setSanitizedSvg(clean);
      setPreviewPngUrl(data.previewDataUrl ?? null);
      setViewMode('svg');
      setStatusMsg('Nano Banana 3 layered SVG generated and sanitized for live editing.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error calling Concept Studio API.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadSvg = () => {
    const svgEl = canvasHostRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(svgEl);
    const cleanDownload = DOMPurify.sanitize(raw, { USE_PROFILES: { svg: true } });
    const blob = new Blob([cleanDownload], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dr-interiors-concept-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedLayer =
    selectedLayerIndex !== null ? layers[selectedLayerIndex] ?? null : null;

  return (
    <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-12 lg:py-16 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4AF6A]">
            Concept Layer Studio · Nano Banana 3 SVG
          </p>
          <h1 className="font-display text-4xl lg:text-5xl font-medium text-[#F4F2EE]">
            Editable floor plans &amp; architectural elevations.
          </h1>
          <p className="text-sm lg:text-base text-[#A1A1AA]">
            Generate layered vector drawings with Nano Banana 3 or customize studio architectural
            blueprints—toggle and reorder layers, edit room labels live, restyle finishes, and
            export clean SVG files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {CONCEPT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleLoadTemplate(tpl.id)}
              className="px-3.5 py-2 text-xs font-medium bg-[#141418] text-[#F4F2EE] border border-white/10 rounded-lg hover:border-[#D4AF6A] transition-colors whitespace-nowrap cursor-pointer"
            >
              Load: {tpl.title}
            </button>
          ))}
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .svg</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-[#18181D] border border-[#D4AF6A]/40 text-xs text-[#F4F2EE]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 3 Cols: Prompt & Nano Banana 3 Controls */}
        <form
          onSubmit={handleGenerateLayers}
          className="lg:col-span-3 p-5 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-[#F4F2EE]">
            <Wand2 className="w-4 h-4 text-[#D4AF6A]" />
            <span>Generate Layered SVG</span>
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">Space Type</label>
            <select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
            >
              <option>Living &amp; Dining Residence</option>
              <option>Bespoke Culinary Atelier</option>
              <option>Master Suite &amp; Bath</option>
              <option>Boutique Lounge Atrium</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">Drawing Type</label>
            <select
              value={drawingMode}
              onChange={(e) => setDrawingMode(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
            >
              <option>Architectural Floor Plan</option>
              <option>Interior Wall Elevation</option>
              <option>Lighting &amp; Furniture Layout</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">Reasoning Depth</label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#18181D] border border-white/[0.08] rounded-lg">
              {(['MEDIUM', 'HIGH'] as const).map((depth) => (
                <button
                  key={depth}
                  type="button"
                  onClick={() => setThinkingDepth(depth)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    thinkingDepth === depth
                      ? 'bg-[#D4AF6A] text-[#0A0A0C]'
                      : 'text-[#A1A1AA] hover:text-[#F4F2EE]'
                  }`}
                >
                  {depth === 'MEDIUM' ? 'Standard' : 'Detailed'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">Design Brief Prompt</label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs leading-relaxed bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
            />
          </div>

          <button
            type="submit"
            disabled={isGenerating}
            className="w-full py-2.5 px-4 text-xs font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isGenerating ? 'Synthesizing Vector Layers...' : 'Generate with Nano Banana 3'}
          </button>

          <button
            type="button"
            onClick={() => handleLoadTemplate(CONCEPT_TEMPLATES[0].id)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs text-[#A1A1AA] hover:text-[#F4F2EE] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Penthouse Plan</span>
          </button>
        </form>

        {/* Center 6 Cols: Sanitized Interactive SVG Canvas */}
        <div className="lg:col-span-6 bg-[#141418] border border-white/[0.08] rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
              <Layers className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span className="font-mono tabular-nums">
                {layers.length} Editable &lt;g&gt; Layers · {textNodes.length} Labels
              </span>
            </div>

            {previewPngUrl && (
              <div className="inline-flex p-0.5 bg-[#18181D] border border-white/10 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode('svg')}
                  className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                    viewMode === 'svg' ? 'bg-[#D4AF6A] text-[#0A0A0C] font-medium' : 'text-[#A1A1AA]'
                  }`}
                >
                  Vector Canvas
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                    viewMode === 'preview'
                      ? 'bg-[#D4AF6A] text-[#0A0A0C] font-medium'
                      : 'text-[#A1A1AA]'
                  }`}
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>PNG Preview</span>
                </button>
              </div>
            )}
          </div>

          <div className="p-4 lg:p-6 bg-[#0B0B0E] min-h-[420px] flex items-center justify-center">
            {viewMode === 'preview' && previewPngUrl && (
              <img
                src={previewPngUrl}
                alt="Nano Banana 3 concept preview"
                referrerPolicy="no-referrer"
                className="max-h-[540px] w-auto rounded-lg border border-white/10"
              />
            )}
            <div
              ref={canvasHostRef}
              className={
                viewMode === 'preview' && previewPngUrl
                  ? 'hidden'
                  : 'w-full flex items-center justify-center overflow-auto'
              }
            />
          </div>
        </div>

        {/* Right 3 Cols: Layer Stack, Palette & Live Text Inspector */}
        <div className="lg:col-span-3 space-y-5">
          {/* Layer Stack */}
          <div className="p-5 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-[0.16em] text-[#D4AF6A]">
                SVG Layers
              </span>
              <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">
                {layers.length}
              </span>
            </div>

            {layers.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">No &lt;g&gt; groups detected in current SVG.</p>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {layers.map((layer) => {
                  const isSel = selectedLayerIndex === layer.index;
                  return (
                    <div
                      key={`${layer.id}-${layer.index}`}
                      className={`p-2 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                        isSel
                          ? 'bg-[#18181D] border-[#D4AF6A]/60'
                          : 'bg-[#101014] border-white/[0.06]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedLayerIndex(layer.index)}
                        className="flex-1 text-left text-xs text-[#F4F2EE] truncate cursor-pointer"
                      >
                        {layer.label}
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Move ${layer.label} down`}
                          disabled={layer.index === 0}
                          onClick={() => handleMoveLayer(layer.index, 'down')}
                          className="p-1 text-[#A1A1AA] hover:text-[#F4F2EE] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${layer.label} up`}
                          disabled={layer.index === layers.length - 1}
                          onClick={() => handleMoveLayer(layer.index, 'up')}
                          className="p-1 text-[#A1A1AA] hover:text-[#F4F2EE] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Toggle visibility for ${layer.label}`}
                          onClick={() => handleToggleLayer(layer.index)}
                          className="p-1 text-[#A1A1AA] hover:text-[#D4AF6A] cursor-pointer"
                        >
                          {layer.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-white/30" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Layer Color Restyling */}
            {selectedLayer && (
              <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs text-[#F4F2EE]">
                  <Palette className="w-3.5 h-3.5 text-[#D4AF6A]" />
                  <span className="truncate">Restyle: {selectedLayer.label}</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                    <span>Fill Palette</span>
                    <input
                      type="color"
                      value={selectedLayer.fillOverride || '#D4AF6A'}
                      onChange={(e) =>
                        handleRestyleLayer(selectedLayer.index, 'fill', e.target.value)
                      }
                      aria-label="Custom fill color"
                      className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {LUXURY_SWATCHES.map((swatch) => (
                      <button
                        key={`fill-${swatch.hex}`}
                        type="button"
                        title={`Fill: ${swatch.name}`}
                        onClick={() =>
                          handleRestyleLayer(selectedLayer.index, 'fill', swatch.hex)
                        }
                        style={{ backgroundColor: swatch.hex }}
                        className="w-6 h-6 rounded-md border border-white/20 cursor-pointer hover:scale-105 transition-transform"
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                    <span>Stroke / Linework</span>
                    <input
                      type="color"
                      value={selectedLayer.strokeOverride || '#F4F2EE'}
                      onChange={(e) =>
                        handleRestyleLayer(selectedLayer.index, 'stroke', e.target.value)
                      }
                      aria-label="Custom stroke color"
                      className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {LUXURY_SWATCHES.map((swatch) => (
                      <button
                        key={`stroke-${swatch.hex}`}
                        type="button"
                        title={`Stroke: ${swatch.name}`}
                        onClick={() =>
                          handleRestyleLayer(selectedLayer.index, 'stroke', swatch.hex)
                        }
                        style={{ backgroundColor: swatch.hex }}
                        className="w-6 h-6 rounded-md border border-white/20 cursor-pointer hover:scale-105 transition-transform"
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Text Annotation Editor */}
          <div className="p-5 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[#D4AF6A]">
              <TypeIcon className="w-3.5 h-3.5" />
              <span>Live Text Labels</span>
            </div>
            {textNodes.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">No &lt;text&gt; annotations found in SVG.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {textNodes.map((txt) => (
                  <input
                    key={`${txt.id}-${txt.index}`}
                    type="text"
                    value={txt.content}
                    onChange={(e) => handleEditText(txt.index, e.target.value)}
                    aria-label={`Edit label ${txt.index + 1}`}
                    className="w-full px-2.5 py-1.5 text-xs bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
