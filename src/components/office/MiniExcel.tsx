import React, { useState, useEffect, useMemo } from 'react';
import {
  Table, Save, Bold, Italic, AlignLeft, AlignCenter, AlignRight,
  Plus, Minus, Sigma, Download, Trash2, Maximize2, Minimize2
} from 'lucide-react';

interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
  bg?: string;
  color?: string;
}

interface ExcelPayload {
  grid: string[][];
  styles?: Record<string, CellStyle>;
}

interface MiniExcelProps {
  initialContent?: string[][] | ExcelPayload | null;
  onSave: (content: ExcelPayload) => void;
  onFullscreenChange?: (fullscreen: boolean) => void;
}

const createEmptyGrid = (rows = 12, cols = 6): string[][] =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, () => ''));

const colIndexToLetter = (idx: number): string => String.fromCharCode(65 + idx);
const letterToColIndex = (letters: string): number => letters.toUpperCase().charCodeAt(0) - 65;
const cellKey = (r: number, c: number) => `${colIndexToLetter(c)}${r + 1}`;

// Safe recursive-descent arithmetic evaluator (no eval)
const evalArithmetic = (expr: string): number => {
  let pos = 0;
  const skipWs = () => {
    while (pos < expr.length && /\s/.test(expr[pos])) pos++;
  };

  const parseExpression = (): number => {
    let val = parseTerm();
    while (true) {
      skipWs();
      if (expr[pos] === '+') {
        pos++;
        val += parseTerm();
      } else if (expr[pos] === '-') {
        pos++;
        val -= parseTerm();
      } else {
        break;
      }
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parsePower();
    while (true) {
      skipWs();
      if (expr[pos] === '*') {
        pos++;
        val *= parsePower();
      } else if (expr[pos] === '/') {
        pos++;
        const divisor = parsePower();
        if (divisor === 0) throw new Error('DIV0');
        val /= divisor;
      } else {
        break;
      }
    }
    return val;
  };

  const parsePower = (): number => {
    let base = parseFactor();
    skipWs();
    if (expr[pos] === '^') {
      pos++;
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  };

  const parseFactor = (): number => {
    skipWs();
    if (expr[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (expr[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (expr[pos] === '(') {
      pos++;
      const val = parseExpression();
      skipWs();
      if (expr[pos] !== ')') throw new Error('SYNTAX');
      pos++;
      return val;
    }
    const match = expr.slice(pos).match(/^\d+(\.\d+)?/);
    if (!match) throw new Error('SYNTAX');
    pos += match[0].length;
    return parseFloat(match[0]);
  };

  const result = parseExpression();
  skipWs();
  if (pos < expr.length) throw new Error('SYNTAX');
  return result;
};

export const MiniExcel: React.FC<MiniExcelProps> = ({ initialContent, onSave, onFullscreenChange }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [grid, setGrid] = useState<string[][]>(() => createEmptyGrid());
  const [styles, setStyles] = useState<Record<string, CellStyle>>({});
  const [activeCell, setActiveCell] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [editingCell, setEditingCell] = useState<{ r: number; c: number } | null>(null);

  useEffect(() => {
    if (!initialContent) {
      setGrid(createEmptyGrid());
      setStyles({});
    } else if (Array.isArray(initialContent)) {
      setGrid(initialContent.map(row => [...row]));
      setStyles({});
    } else if (initialContent.grid) {
      setGrid(initialContent.grid.map(row => [...row]));
      setStyles(initialContent.styles || {});
    }
    setActiveCell({ r: 0, c: 0 });
    setEditingCell(null);
  }, [initialContent]);

  const evaluateCell = useMemo(() => {
    const compute = (r: number, c: number, visited: Set<string>): string => {
      if (r < 0 || r >= grid.length || c < 0 || c >= (grid[0]?.length || 0)) return '';
      const raw = (grid[r][c] ?? '').trim();
      if (!raw.startsWith('=')) return raw;

      const key = `${r},${c}`;
      if (visited.has(key)) return '#CIRC!';
      const nextVisited = new Set(visited);
      nextVisited.add(key);

      let formula = raw.slice(1).trim();

      const getNumericRange = (rangeStr: string): number[] => {
        const nums: number[] = [];
        const parts = rangeStr.split(/[;,]/).map(s => s.trim()).filter(Boolean);
        for (const part of parts) {
          const rangeMatch = part.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/i);
          if (rangeMatch) {
            const c1 = letterToColIndex(rangeMatch[1]);
            const r1 = parseInt(rangeMatch[2], 10) - 1;
            const c2 = letterToColIndex(rangeMatch[3]);
            const r2 = parseInt(rangeMatch[4], 10) - 1;
            const minR = Math.min(r1, r2);
            const maxR = Math.max(r1, r2);
            const minC = Math.min(c1, c2);
            const maxC = Math.max(c1, c2);
            for (let ri = minR; ri <= maxR; ri++) {
              for (let ci = minC; ci <= maxC; ci++) {
                const v = parseFloat(compute(ri, ci, nextVisited).replace(',', '.'));
                if (!isNaN(v)) nums.push(v);
              }
            }
          } else {
            const cellMatch = part.match(/^([A-Z]+)(\d+)$/i);
            if (cellMatch) {
              const ci = letterToColIndex(cellMatch[1]);
              const ri = parseInt(cellMatch[2], 10) - 1;
              const v = parseFloat(compute(ri, ci, nextVisited).replace(',', '.'));
              if (!isNaN(v)) nums.push(v);
            } else {
              const direct = parseFloat(part.replace(',', '.'));
              if (!isNaN(direct)) nums.push(direct);
            }
          }
        }
        return nums;
      };

      try {
        // Resolve functions like SOMME(...), SUM(...), MOYENNE(...), AVERAGE(...), MIN(...), MAX(...), NB(...), COUNT(...)
        formula = formula.replace(
          /\b(SOMME|SUM|MOYENNE|MOY|AVERAGE|MIN|MAX|NB|COUNT)\(([^)]+)\)/gi,
          (_, fnName: string, args: string) => {
            const fn = fnName.toUpperCase();
            const vals = getNumericRange(args);
            if (fn === 'SOMME' || fn === 'SUM') return String(vals.reduce((a, b) => a + b, 0));
            if (fn === 'MOYENNE' || fn === 'MOY' || fn === 'AVERAGE') {
              return vals.length ? String(vals.reduce((a, b) => a + b, 0) / vals.length) : '0';
            }
            if (fn === 'MIN') return vals.length ? String(Math.min(...vals)) : '0';
            if (fn === 'MAX') return vals.length ? String(Math.max(...vals)) : '0';
            if (fn === 'NB' || fn === 'COUNT') return String(vals.length);
            return '0';
          }
        );

        // Replace remaining cell references (e.g. A1, B2)
        formula = formula.replace(/\b([A-Z]+)(\d+)\b/gi, (_, colLet: string, rowNum: string) => {
          const ci = letterToColIndex(colLet);
          const ri = parseInt(rowNum, 10) - 1;
          const resolved = compute(ri, ci, nextVisited);
          const num = parseFloat(resolved.replace(',', '.'));
          return isNaN(num) ? '0' : String(num);
        });

        formula = formula.replace(/,/g, '.');
        const value = evalArithmetic(formula);
        return Number.isInteger(value) ? String(value) : Number(value.toFixed(4)).toString();
      } catch {
        return '#ERR!';
      }
    };

    return (r: number, c: number) => compute(r, c, new Set());
  }, [grid]);

  const updateCell = (r: number, c: number, val: string) => {
    setGrid(prev => prev.map((row, rIdx) => (rIdx === r ? row.map((cell, cIdx) => (cIdx === c ? val : cell)) : row)));
  };

  const activeKey = cellKey(activeCell.r, activeCell.c);
  const activeStyle = styles[activeKey] || {};
  const activeRaw = grid[activeCell.r]?.[activeCell.c] ?? '';

  const updateActiveStyle = (patch: Partial<CellStyle>) => {
    setStyles(prev => ({
      ...prev,
      [activeKey]: { ...(prev[activeKey] || {}), ...patch },
    }));
  };

  const addRow = () => {
    const colCount = grid[0]?.length || 5;
    setGrid(prev => [...prev, Array(colCount).fill('')]);
  };

  const removeRow = () => {
    if (grid.length <= 1) return;
    setGrid(prev => prev.slice(0, -1));
    setActiveCell(prev => ({ ...prev, r: Math.min(prev.r, grid.length - 2) }));
  };

  const addColumn = () => {
    if ((grid[0]?.length || 0) >= 26) return;
    setGrid(prev => prev.map(row => [...row, '']));
  };

  const removeColumn = () => {
    if ((grid[0]?.length || 0) <= 1) return;
    const newColCount = (grid[0]?.length || 1) - 1;
    setGrid(prev => prev.map(row => row.slice(0, -1)));
    setActiveCell(prev => ({ ...prev, c: Math.min(prev.c, newColCount - 1) }));
  };

  const insertAutoSum = () => {
    const { r, c } = activeCell;
    const colLet = colIndexToLetter(c);
    if (r > 0) {
      updateCell(r, c, `=SOMME(${colLet}1:${colLet}${r})`);
    } else {
      updateCell(r, c, '=SOMME(A1:A5)');
    }
  };

  const exportCsv = () => {
    const rows = grid.map((row, r) =>
      row
        .map((_, c) => {
          const val = evaluateCell(r, c);
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(';')
    );
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'feuille-excel.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearSheet = () => {
    setGrid(createEmptyGrid(grid.length, grid[0]?.length || 6));
    setStyles({});
  };

  const summaryStats = useMemo(() => {
    const nums: number[] = [];
    let filled = 0;
    grid.forEach((row, r) =>
      row.forEach((_, c) => {
        const computed = evaluateCell(r, c);
        if (computed !== '') {
          filled++;
          const n = parseFloat(computed.replace(',', '.'));
          if (!isNaN(n)) nums.push(n);
        }
      })
    );
    const sum = nums.reduce((a, b) => a + b, 0);
    const avg = nums.length ? sum / nums.length : 0;
    return {
      filled,
      sum: Number(sum.toFixed(2)),
      avg: Number(avg.toFixed(2)),
    };
  }, [grid, evaluateCell]);

  const colCount = grid[0]?.length || 6;

  const toggleFullscreen = () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    onFullscreenChange?.(next);
  };

  return (
    <div className={isFullscreen ? 'fixed inset-0 z-[300] bg-white p-3 md:p-5 flex flex-col space-y-2' : 'h-full flex flex-col space-y-2'}>
      {/* Excel Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#217346] text-white px-4 py-2 rounded-[2px]">
        <div className="flex items-center gap-2">
          <Table className="w-4 h-4" />
          <h3 className="text-sm font-semibold">Excel</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-[2px] font-semibold flex items-center gap-1.5 text-xs transition-colors"
            title={isFullscreen ? 'Quitter le plein écran' : 'Mode plein écran'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Quitter plein écran' : 'Plein écran'}</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-[2px] font-semibold flex items-center gap-1.5 text-xs transition-colors"
            title="Exporter au format CSV"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => onSave({ grid, styles })}
            className="bg-white/20 hover:bg-white/30 text-white px-4 py-1.5 rounded-[2px] font-semibold flex items-center gap-1.5 text-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" /> Enregistrer
          </button>
        </div>
      </div>

      {/* Fluent Ribbon Toolbar */}
      <div className="bg-[#f3f3f3] border border-neutral-300 rounded-[2px] px-2.5 py-2 flex flex-wrap items-center gap-1.5 select-none">
        {/* Bold / Italic */}
        <div className="flex items-center gap-0.5 pr-2 border-r border-neutral-300">
          <button
            type="button"
            onClick={() => updateActiveStyle({ bold: !activeStyle.bold })}
            className={`p-1.5 rounded-[2px] transition-colors ${activeStyle.bold ? 'bg-[#217346] text-white' : 'text-neutral-700 hover:bg-neutral-200'}`}
            title="Gras"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => updateActiveStyle({ italic: !activeStyle.italic })}
            className={`p-1.5 rounded-[2px] transition-colors ${activeStyle.italic ? 'bg-[#217346] text-white' : 'text-neutral-700 hover:bg-neutral-200'}`}
            title="Italique"
          >
            <Italic className="w-4 h-4" />
          </button>
        </div>

        {/* Alignment */}
        <div className="flex items-center gap-0.5 pr-2 border-r border-neutral-300">
          <button
            type="button"
            onClick={() => updateActiveStyle({ align: 'left' })}
            className={`p-1.5 rounded-[2px] transition-colors ${(activeStyle.align || 'left') === 'left' ? 'bg-neutral-300 text-neutral-900' : 'text-neutral-700 hover:bg-neutral-200'}`}
            title="Aligner à gauche"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => updateActiveStyle({ align: 'center' })}
            className={`p-1.5 rounded-[2px] transition-colors ${activeStyle.align === 'center' ? 'bg-neutral-300 text-neutral-900' : 'text-neutral-700 hover:bg-neutral-200'}`}
            title="Centrer"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => updateActiveStyle({ align: 'right' })}
            className={`p-1.5 rounded-[2px] transition-colors ${activeStyle.align === 'right' ? 'bg-neutral-300 text-neutral-900' : 'text-neutral-700 hover:bg-neutral-200'}`}
            title="Aligner à droite"
          >
            <AlignRight className="w-4 h-4" />
          </button>
        </div>

        {/* Cell Background & Text Color */}
        <div className="flex items-center gap-1.5 pr-2 border-r border-neutral-300">
          <label className="flex items-center gap-1 text-[11px] font-semibold text-neutral-600 cursor-pointer" title="Couleur de fond de la cellule">
            <span>Fond</span>
            <input
              type="color"
              value={activeStyle.bg || '#ffffff'}
              onChange={e => updateActiveStyle({ bg: e.target.value })}
              className="w-6 h-6 rounded-[2px] border border-neutral-300 bg-white cursor-pointer"
            />
          </label>
          <label className="flex items-center gap-1 text-[11px] font-semibold text-neutral-600 cursor-pointer" title="Couleur du texte">
            <span>A</span>
            <input
              type="color"
              value={activeStyle.color || '#171717'}
              onChange={e => updateActiveStyle({ color: e.target.value })}
              className="w-6 h-6 rounded-[2px] border border-neutral-300 bg-white cursor-pointer"
            />
          </label>
        </div>

        {/* AutoSum & Rows/Cols */}
        <div className="flex flex-wrap items-center gap-1 pr-2 border-r border-neutral-300">
          <button
            type="button"
            onClick={insertAutoSum}
            className="px-2.5 py-1 bg-white border border-neutral-300 hover:border-[#217346] hover:text-[#217346] rounded-[2px] text-xs font-semibold flex items-center gap-1 text-neutral-800 transition-colors"
            title="Insérer =SOMME(...) pour la colonne"
          >
            <Sigma className="w-3.5 h-3.5 text-[#217346]" /> Somme auto
          </button>
          <button
            type="button"
            onClick={addRow}
            className="px-2 py-1 bg-white border border-neutral-300 hover:bg-neutral-100 rounded-[2px] text-xs font-semibold flex items-center gap-1 text-neutral-700"
            title="Ajouter une ligne"
          >
            <Plus className="w-3 h-3" /> Ligne
          </button>
          <button
            type="button"
            onClick={removeRow}
            className="px-2 py-1 bg-white border border-neutral-300 hover:bg-neutral-100 rounded-[2px] text-xs font-semibold flex items-center gap-1 text-neutral-700"
            title="Retirer la dernière ligne"
          >
            <Minus className="w-3 h-3" /> Ligne
          </button>
          <button
            type="button"
            onClick={addColumn}
            className="px-2 py-1 bg-white border border-neutral-300 hover:bg-neutral-100 rounded-[2px] text-xs font-semibold flex items-center gap-1 text-neutral-700"
            title="Ajouter une colonne"
          >
            <Plus className="w-3 h-3" /> Col
          </button>
          <button
            type="button"
            onClick={removeColumn}
            className="px-2 py-1 bg-white border border-neutral-300 hover:bg-neutral-100 rounded-[2px] text-xs font-semibold flex items-center gap-1 text-neutral-700"
            title="Retirer la dernière colonne"
          >
            <Minus className="w-3 h-3" /> Col
          </button>
        </div>

        <button
          type="button"
          onClick={clearSheet}
          className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-red-50 hover:text-[#d13438] transition-colors"
          title="Vider tout le tableau"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Formula Bar */}
      <div className="flex items-center gap-2 bg-white border border-neutral-300 rounded-[2px] px-2.5 py-1.5">
        <span className="px-2 py-0.5 bg-[#f3f3f3] border border-neutral-300 rounded-[2px] text-xs font-mono font-semibold text-neutral-800 min-w-[44px] text-center">
          {activeKey}
        </span>
        <span className="text-xs font-serif italic font-bold text-[#217346] px-1 select-none">fx</span>
        <input
          type="text"
          value={activeRaw}
          onChange={e => updateCell(activeCell.r, activeCell.c, e.target.value)}
          placeholder="Saisissez une valeur ou une formule (ex: =SOMME(A1:A5), =MOYENNE(B1:B4), =A1+B1)"
          className="flex-1 text-xs md:text-sm font-mono text-neutral-900 outline-none bg-transparent"
        />
      </div>

      {/* Spreadsheet Grid */}
      <div className="flex-1 overflow-auto bg-white border border-neutral-300 rounded-[2px]">
        <table className="w-full border-collapse min-w-[520px]">
          <thead>
            <tr className="bg-[#f3f3f3]">
              <th className="w-10 border border-neutral-300 p-1.5 text-xs font-semibold text-neutral-600" />
              {Array.from({ length: colCount }, (_, c) => (
                <th
                  key={c}
                  className={`border border-neutral-300 p-1.5 text-xs font-semibold text-center min-w-[90px] ${
                    activeCell.c === c ? 'bg-[#e7f3ec] text-[#217346]' : 'text-neutral-700'
                  }`}
                >
                  {colIndexToLetter(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, r) => (
              <tr key={r}>
                <td
                  className={`border border-neutral-300 p-1.5 text-xs font-semibold text-center tabular-nums ${
                    activeCell.r === r ? 'bg-[#e7f3ec] text-[#217346]' : 'bg-[#f3f3f3] text-neutral-600'
                  }`}
                >
                  {r + 1}
                </td>
                {row.map((cell, c) => {
                  const isActive = activeCell.r === r && activeCell.c === c;
                  const isEditing = editingCell?.r === r && editingCell?.c === c;
                  const k = cellKey(r, c);
                  const st = styles[k] || {};
                  const displayed = isEditing ? cell : evaluateCell(r, c);

                  return (
                    <td
                      key={c}
                      style={{ backgroundColor: st.bg || (isActive ? '#f4fbf7' : '#ffffff') }}
                      className={`border p-0 ${isActive ? 'border-[#217346] ring-1 ring-inset ring-[#217346]' : 'border-neutral-300'}`}
                    >
                      <input
                        value={displayed}
                        onFocus={() => {
                          setActiveCell({ r, c });
                          setEditingCell({ r, c });
                        }}
                        onBlur={() => setEditingCell(null)}
                        onChange={e => updateCell(r, c, e.target.value)}
                        style={{
                          fontWeight: st.bold ? 700 : 400,
                          fontStyle: st.italic ? 'italic' : 'normal',
                          textAlign: st.align || 'left',
                          color: st.color || '#171717',
                        }}
                        className="w-full p-2 text-xs md:text-sm bg-transparent focus:outline-none"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Excel Status Bar */}
      <div className="bg-[#f3f3f3] border border-neutral-300 rounded-[2px] px-3 py-1.5 flex flex-wrap items-center justify-between text-[11px] text-neutral-600 select-none">
        <span>Astuce : utilisez <code className="font-mono text-[#217346] font-semibold">=SOMME(A1:A5)</code>, <code className="font-mono text-[#217346] font-semibold">=MOYENNE(...)</code>, <code className="font-mono text-[#217346] font-semibold">=MIN(...)</code>, <code className="font-mono text-[#217346] font-semibold">=MAX(...)</code></span>
        <div className="flex items-center gap-4 tabular-nums">
          <span>Cellules : <strong className="text-neutral-900">{summaryStats.filled}</strong></span>
          <span>Somme : <strong className="text-neutral-900">{summaryStats.sum}</strong></span>
          <span>Moyenne : <strong className="text-neutral-900">{summaryStats.avg}</strong></span>
        </div>
      </div>
    </div>
  );
};
