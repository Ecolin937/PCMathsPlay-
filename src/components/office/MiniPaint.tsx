import React, { useState, useEffect, useRef } from 'react';
import {
  Palette, Save, Pencil, Eraser, Type, Slash, Square, Circle,
  PaintBucket, Undo2, Redo2, Download, Trash2, Check, X, Maximize2, Minimize2
} from 'lucide-react';

type PaintTool = 'draw' | 'eraser' | 'line' | 'rect' | 'circle' | 'fill' | 'text';

interface MiniPaintProps {
  initialContent?: string | null;
  onSave: (content: string | undefined) => void;
  onFullscreenChange?: (fullscreen: boolean) => void;
}

const QUICK_COLORS = [
  '#000000', '#7f7f7f', '#ffffff', '#e81123',
  '#ff8c00', '#fff100', '#107c10', '#00bcf2',
  '#0078d4', '#744da9', '#e3008c', '#8e562e',
];

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
};

export const MiniPaint: React.FC<MiniPaintProps> = ({ initialContent, onSave, onFullscreenChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasInitializedRef = useRef(false);
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null);
  const snapshotDataRef = useRef<ImageData | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#0078d4');
  const [brushSize, setBrushSize] = useState(5);
  const [tool, setTool] = useState<PaintTool>('draw');
  const [fillShape, setFillShape] = useState(false);
  const [fontSize, setFontSize] = useState(24);
  const [textInput, setTextInput] = useState<{ x: number; y: number; value: string } | null>(null);

  const historyRef = useRef<string[]>([]);
  const historyIdxRef = useRef(-1);
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });

  const syncHistoryState = () => {
    setHistoryState({
      canUndo: historyIdxRef.current > 0,
      canRedo: historyIdxRef.current >= 0 && historyIdxRef.current < historyRef.current.length - 1,
    });
  };

  const pushHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();
    const trimmed = historyRef.current.slice(0, historyIdxRef.current + 1);
    trimmed.push(dataUrl);
    if (trimmed.length > 25) trimmed.shift();
    historyRef.current = trimmed;
    historyIdxRef.current = trimmed.length - 1;
    syncHistoryState();
  };

  const restoreFromDataUrl = (dataUrl: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = dataUrl;
  };

  const handleUndo = () => {
    if (historyIdxRef.current <= 0) return;
    historyIdxRef.current -= 1;
    restoreFromDataUrl(historyRef.current[historyIdxRef.current]);
    syncHistoryState();
  };

  const handleRedo = () => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    historyIdxRef.current += 1;
    restoreFromDataUrl(historyRef.current[historyIdxRef.current]);
    syncHistoryState();
  };

  useEffect(() => {
    hasInitializedRef.current = false;
    historyRef.current = [];
    historyIdxRef.current = -1;
    syncHistoryState();
  }, [initialContent]);

  useEffect(() => {
    const updateCanvasSize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (container && canvas) {
        const rect = container.getBoundingClientRect();
        const width = Math.round(rect.width);
        const height = Math.round(rect.height);
        if (width === 0 || height === 0) return;
        if (hasInitializedRef.current && canvas.width === width && canvas.height === height) return;

        let snapshot: string | null = null;
        if (hasInitializedRef.current && canvas.width > 0 && canvas.height > 0) {
          snapshot = canvas.toDataURL();
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          const source = snapshot || initialContent;
          if (source) {
            const img = new Image();
            img.onload = () => {
              ctx.drawImage(img, 0, 0, width, height);
              if (historyRef.current.length === 0) pushHistory();
            };
            img.src = source;
          } else if (historyRef.current.length === 0) {
            pushHistory();
          }
        }
        hasInitializedRef.current = true;
      }
    };

    updateCanvasSize();
    const observer = new ResizeObserver(updateCanvasSize);
    if (containerRef.current) observer.observe(containerRef.current);
    window.addEventListener('resize', updateCanvasSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateCanvasSize);
    };
  }, [initialContent, isFullscreen]);

  const commitText = () => {
    if (!textInput) return;
    const trimmed = textInput.value.trim();
    if (trimmed) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.font = `bold ${fontSize}px "Segoe UI", sans-serif`;
        ctx.fillStyle = color;
        ctx.textBaseline = 'top';
        ctx.fillText(trimmed, textInput.x, textInput.y);
        pushHistory();
      }
    }
    setTextInput(null);
  };

  const getPointerCoords = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.round(clientX - rect.left),
      y: Math.round(clientY - rect.top),
    };
  };

  const floodFill = (startX: number, startY: number, fillHex: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    if (startX < 0 || startX >= w || startY < 0 || startY >= h) return;

    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const startIdx = (startY * w + startX) * 4;
    const targetR = data[startIdx];
    const targetG = data[startIdx + 1];
    const targetB = data[startIdx + 2];

    const [fillR, fillG, fillB] = hexToRgb(fillHex);
    if (
      Math.abs(targetR - fillR) < 4 &&
      Math.abs(targetG - fillG) < 4 &&
      Math.abs(targetB - fillB) < 4
    ) {
      return;
    }

    const tolerance = 32;
    const matchesTarget = (idx: number) =>
      Math.abs(data[idx] - targetR) <= tolerance &&
      Math.abs(data[idx + 1] - targetG) <= tolerance &&
      Math.abs(data[idx + 2] - targetB) <= tolerance;

    const visited = new Uint8Array(w * h);
    const stack: number[] = [startX, startY];

    while (stack.length > 0) {
      const y = stack.pop()!;
      const x = stack.pop()!;
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const pIdx = y * w + x;
      if (visited[pIdx]) continue;
      const dIdx = pIdx * 4;
      if (!matchesTarget(dIdx)) continue;

      visited[pIdx] = 1;
      data[dIdx] = fillR;
      data[dIdx + 1] = fillG;
      data[dIdx + 2] = fillB;
      data[dIdx + 3] = 255;

      stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
    }

    ctx.putImageData(imageData, 0, 0);
    pushHistory();
  };

  const handleCanvasStart = (e: any) => {
    const coords = getPointerCoords(e);

    if (tool === 'text') {
      if (e.cancelable) e.preventDefault();
      if (textInput) commitText();
      setTextInput({ x: coords.x, y: coords.y, value: '' });
      return;
    }

    if (tool === 'fill') {
      if (e.cancelable) e.preventDefault();
      floodFill(coords.x, coords.y, color);
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      shapeStartRef.current = coords;
      snapshotDataRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      setIsDrawing(true);
      return;
    }

    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    drawStrokePoint(coords.x, coords.y);
  };

  const drawStrokePoint = (x: number, y: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;
    const isEraser = tool === 'eraser';
    ctx.lineWidth = isEraser ? Math.max(brushSize, 12) : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isEraser ? '#ffffff' : color;
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const drawShapePreview = (x: number, y: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const start = shapeStartRef.current;
    const snap = snapshotDataRef.current;
    if (!ctx || !canvas || !start || !snap) return;

    ctx.putImageData(snap, 0, 0);
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    if (tool === 'line') {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else if (tool === 'rect') {
      const w = x - start.x;
      const h = y - start.y;
      if (fillShape) {
        ctx.fillRect(start.x, start.y, w, h);
      } else {
        ctx.strokeRect(start.x, start.y, w, h);
      }
    } else if (tool === 'circle') {
      const rx = Math.abs(x - start.x) / 2;
      const ry = Math.abs(y - start.y) / 2;
      const cx = (start.x + x) / 2;
      const cy = (start.y + y) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      if (fillShape) ctx.fill();
      else ctx.stroke();
    }
  };

  const handleCanvasMove = (e: any) => {
    if (!isDrawing) return;
    const { x, y } = getPointerCoords(e);
    if (tool === 'draw' || tool === 'eraser') {
      drawStrokePoint(x, y);
    } else if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      drawShapePreview(x, y);
    }
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const ctx = canvasRef.current?.getContext('2d');
    ctx?.beginPath();
    shapeStartRef.current = null;
    snapshotDataRef.current = null;
    pushHistory();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      pushHistory();
    }
    setTextInput(null);
  };

  const downloadPng = () => {
    commitText();
    const url = canvasRef.current?.toDataURL('image/png');
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dessin-paint.png';
    a.click();
  };

  const selectTool = (next: PaintTool) => {
    if (tool === 'text' && next !== 'text') commitText();
    setTool(next);
  };

  const toolHints: Record<PaintTool, string> = {
    draw: 'Pinceau actif : dessinez librement sur la toile.',
    eraser: 'Gomme active : maintenez le clic et glissez pour effacer.',
    line: 'Ligne : cliquez et glissez d’un point à un autre.',
    rect: 'Rectangle : cliquez et glissez pour tracer un rectangle.',
    circle: 'Cercle : cliquez et glissez pour tracer un cercle ou une ellipse.',
    fill: 'Remplissage : cliquez dans une zone pour la remplir avec la couleur choisie.',
    text: 'Texte : cliquez sur la toile pour placer votre texte, puis appuyez sur Entrée pour valider.',
  };

  const toggleFullscreen = () => {
    commitText();
    const next = !isFullscreen;
    setIsFullscreen(next);
    onFullscreenChange?.(next);
  };

  return (
    <div className={isFullscreen ? 'fixed inset-0 z-[300] bg-white p-3 md:p-5 flex flex-col space-y-2' : 'h-full flex flex-col space-y-2'}>
      {/* Paint Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#744da9] text-white px-4 py-2 rounded-[2px]">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4" />
          <h3 className="text-sm font-semibold">Paint</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-[2px] font-semibold flex items-center gap-1.5 text-xs transition-colors"
            title={isFullscreen ? 'Quitter le plein écran' : 'Mode plein écran'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Quitter plein écran' : 'Plein écran'}</span>
          </button>
          <button
            type="button"
            onClick={downloadPng}
            className="bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-[2px] font-semibold flex items-center gap-1.5 text-xs transition-colors"
            title="Télécharger l'image en PNG"
          >
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
          <button
            type="button"
            onClick={() => {
              commitText();
              setTimeout(() => onSave(canvasRef.current?.toDataURL()), 0);
            }}
            className="bg-white/25 hover:bg-white/35 text-white px-4 py-1.5 rounded-[2px] font-semibold flex items-center gap-1.5 text-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" /> Enregistrer
          </button>
        </div>
      </div>

      {/* Paint Fluent Ribbon Toolbar */}
      <div className="bg-[#f3f3f3] border border-neutral-300 rounded-[2px] px-2.5 py-2 flex flex-wrap items-center gap-2 select-none">
        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5 pr-2 border-r border-neutral-300">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!historyState.canUndo}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 disabled:opacity-35 transition-colors"
            title="Annuler"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!historyState.canRedo}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 disabled:opacity-35 transition-colors"
            title="Rétablir"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Drawing Tools + Gomme */}
        <div className="flex flex-wrap items-center gap-1 bg-white border border-neutral-300 rounded-[2px] p-0.5">
          {[
            { id: 'draw' as PaintTool, label: 'Pinceau', icon: <Pencil className="w-3.5 h-3.5" /> },
            { id: 'eraser' as PaintTool, label: 'Gomme', icon: <Eraser className="w-3.5 h-3.5" /> },
            { id: 'fill' as PaintTool, label: 'Remplir', icon: <PaintBucket className="w-3.5 h-3.5" /> },
            { id: 'line' as PaintTool, label: 'Ligne', icon: <Slash className="w-3.5 h-3.5" /> },
            { id: 'rect' as PaintTool, label: 'Rectangle', icon: <Square className="w-3.5 h-3.5" /> },
            { id: 'circle' as PaintTool, label: 'Cercle', icon: <Circle className="w-3.5 h-3.5" /> },
            { id: 'text' as PaintTool, label: 'Texte', icon: <Type className="w-3.5 h-3.5" /> },
          ].map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTool(item.id)}
              className={`px-2.5 py-1 rounded-[2px] text-xs font-semibold flex items-center gap-1 transition-colors ${
                tool === item.id ? 'bg-[#0078d4] text-white' : 'text-neutral-700 hover:bg-neutral-100'
              }`}
              title={item.label}
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Brush / Eraser Size */}
        {tool !== 'text' && tool !== 'fill' && (
          <div className="flex items-center gap-2 px-2 border-l border-r border-neutral-300">
            <span className="text-[11px] font-semibold text-neutral-600 tabular-nums">
              {tool === 'eraser' ? Math.max(brushSize, 12) : brushSize} px
            </span>
            <input
              type="range"
              min={2}
              max={36}
              value={brushSize}
              onChange={e => setBrushSize(Number(e.target.value))}
              className="w-20 accent-[#0078d4]"
              title="Épaisseur du trait / de la gomme"
            />
          </div>
        )}

        {/* Shape Fill Toggle */}
        {(tool === 'rect' || tool === 'circle') && (
          <button
            type="button"
            onClick={() => setFillShape(prev => !prev)}
            className={`px-2.5 py-1 rounded-[2px] text-xs font-semibold border transition-colors ${
              fillShape ? 'bg-[#744da9] text-white border-[#744da9]' : 'bg-white text-neutral-700 border-neutral-300'
            }`}
          >
            {fillShape ? 'Forme remplie' : 'Contour'}
          </button>
        )}

        {/* Text Size */}
        {tool === 'text' && (
          <select
            value={fontSize}
            onChange={e => setFontSize(Number(e.target.value))}
            className="bg-white border border-neutral-300 rounded-[2px] px-2 py-1 text-xs font-semibold text-neutral-800 outline-none"
            title="Taille du texte"
          >
            <option value={16}>16 px</option>
            <option value={24}>24 px</option>
            <option value={32}>32 px</option>
            <option value={48}>48 px</option>
          </select>
        )}

        {/* Quick Color Swatches + Custom Color Picker */}
        <div className="flex items-center gap-1 flex-wrap">
          {QUICK_COLORS.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              style={{ backgroundColor: c }}
              title={c}
              className={`w-5 h-5 rounded-[2px] border transition-transform ${
                color.toLowerCase() === c.toLowerCase()
                  ? 'border-[#0078d4] ring-2 ring-[#0078d4] scale-110'
                  : 'border-neutral-400 hover:scale-105'
              }`}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={e => setColor(e.target.value)}
            className="w-7 h-7 rounded-[2px] border border-neutral-300 bg-white cursor-pointer ml-1"
            title="Couleur personnalisée"
          />
        </div>

        {/* Clear Canvas */}
        <button
          type="button"
          onClick={clearCanvas}
          className="ml-auto bg-white hover:bg-red-50 text-neutral-700 hover:text-[#d13438] border border-neutral-300 px-2.5 py-1 rounded-[2px] text-xs font-semibold flex items-center gap-1 transition-colors"
          title="Effacer toute la toile"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Effacer</span>
        </button>
      </div>

      <p className="text-xs text-[#005a9e]">{toolHints[tool]}</p>

      {/* Drawing Canvas */}
      <div ref={containerRef} className="flex-1 bg-white border border-neutral-300 rounded-[2px] relative min-h-[300px] overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseDown={handleCanvasStart}
          onMouseMove={handleCanvasMove}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={handleCanvasStart}
          onTouchMove={handleCanvasMove}
          onTouchEnd={stopDrawing}
          className="absolute inset-0 cursor-crosshair w-full h-full"
        />

        {textInput && (
          <div
            style={{
              left: Math.min(textInput.x, (containerRef.current?.clientWidth || 300) - 180),
              top: Math.min(textInput.y, (containerRef.current?.clientHeight || 300) - 50),
            }}
            className="absolute z-20 flex items-center gap-1"
          >
            <input
              type="text"
              value={textInput.value}
              onChange={e => setTextInput(prev => (prev ? { ...prev, value: e.target.value } : null))}
              onKeyDown={e => {
                if (e.key === 'Enter') commitText();
                if (e.key === 'Escape') setTextInput(null);
              }}
              autoFocus
              placeholder="Écrire ici..."
              style={{ color, fontSize: `${fontSize}px`, lineHeight: 1.1 }}
              className="bg-white/90 border border-dashed border-[#0078d4] rounded-[2px] px-2 py-0.5 font-sans font-bold outline-none min-w-[140px] max-w-[260px] shadow"
            />
            <button
              type="button"
              onClick={commitText}
              className="p-1.5 bg-[#217346] text-white rounded-[2px] shadow hover:bg-[#1b5e39] transition-colors"
              title="Valider le texte"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setTextInput(null)}
              className="p-1.5 bg-neutral-700 text-white rounded-[2px] shadow hover:bg-neutral-800 transition-colors"
              title="Annuler"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
