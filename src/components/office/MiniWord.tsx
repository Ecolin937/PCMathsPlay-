import React, { useState, useEffect, useRef } from 'react';
import {
  FileText, Save, Bold, Italic, Underline, Strikethrough,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Undo2, Redo2, Highlighter,
  Download, Trash2, RemoveFormatting, Maximize2, Minimize2
} from 'lucide-react';

interface MiniWordProps {
  initialContent?: string;
  onSave: (content: string) => void;
  onFullscreenChange?: (fullscreen: boolean) => void;
}

const escapeHtml = (str: string) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');

const normalizeInitialHtml = (raw?: string) => {
  if (!raw) return '';
  if (/<[a-z][\s\S]*>/i.test(raw)) {
    // Strip any script tags defensively while keeping rich formatting
    return raw.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  }
  return escapeHtml(raw);
};

export const MiniWord: React.FC<MiniWordProps> = ({ initialContent, onSave, onFullscreenChange }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fontFamily, setFontFamily] = useState('Segoe UI');
  const [fontSize, setFontSize] = useState('3');
  const [textColor, setTextColor] = useState('#171717');
  const [highlightColor, setHighlightColor] = useState('#fef08a');
  const [zoom, setZoom] = useState(100);
  const [stats, setStats] = useState({ words: 0, chars: 0 });
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
  });

  const updateStatsAndFormats = () => {
    const el = editorRef.current;
    if (!el) return;
    const plain = (el.innerText || '').replace(/\u00a0/g, ' ');
    const trimmed = plain.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = plain.replace(/\n/g, '').length;
    setStats({ words, chars });

    try {
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strike: document.queryCommandState('strikeThrough'),
      });
    } catch {
      // Ignore queryCommandState errors when editor not focused
    }
  };

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = normalizeInitialHtml(initialContent);
    updateStatsAndFormats();
  }, [initialContent]);

  const execCmd = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    updateStatsAndFormats();
  };

  const handleFontChange = (font: string) => {
    setFontFamily(font);
    execCmd('fontName', font);
  };

  const handleSizeChange = (size: string) => {
    setFontSize(size);
    execCmd('fontSize', size);
  };

  const handleColorChange = (color: string) => {
    setTextColor(color);
    execCmd('foreColor', color);
  };

  const handleHighlight = (color: string) => {
    setHighlightColor(color);
    execCmd('hiliteColor', color);
  };

  const handleDownloadHtml = () => {
    const html = editorRef.current?.innerHTML || '';
    const fullDoc = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>Document Word</title></head><body style="font-family:'Segoe UI',sans-serif;padding:40px;max-width:800px;margin:auto;">${html}</body></html>`;
    const blob = new Blob([fullDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'document-word.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearDoc = () => {
    if (!editorRef.current) return;
    editorRef.current.innerHTML = '';
    editorRef.current.focus();
    updateStatsAndFormats();
  };

  const toggleFullscreen = () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    onFullscreenChange?.(next);
  };

  return (
    <div className={isFullscreen ? 'fixed inset-0 z-[300] bg-white p-3 md:p-5 flex flex-col space-y-2' : 'h-full flex flex-col space-y-2'}>
      {/* Word Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#2b579a] text-white px-4 py-2 rounded-[2px]">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4" />
          <h3 className="text-sm font-semibold">Word</h3>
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
            onClick={handleDownloadHtml}
            className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-[2px] font-semibold flex items-center gap-1.5 text-xs transition-colors"
            title="Télécharger en HTML"
          >
            <Download className="w-3.5 h-3.5" /> Exporter
          </button>
          <button
            type="button"
            onClick={() => onSave(editorRef.current?.innerHTML || '')}
            className="bg-white/20 hover:bg-white/30 text-white px-4 py-1.5 rounded-[2px] font-semibold flex items-center gap-1.5 text-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" /> Enregistrer
          </button>
        </div>
      </div>

      {/* Fluent Ribbon Toolbar */}
      <div className="bg-[#f3f3f3] border border-neutral-300 rounded-[2px] px-2.5 py-2 flex flex-wrap items-center gap-1.5 select-none">
        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5 pr-2 border-r border-neutral-300">
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('undo')}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors"
            title="Annuler"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('redo')}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors"
            title="Rétablir"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Font & Size */}
        <div className="flex items-center gap-1 pr-2 border-r border-neutral-300">
          <select
            value={fontFamily}
            onChange={e => handleFontChange(e.target.value)}
            className="bg-white border border-neutral-300 rounded-[2px] px-2 py-1 text-xs text-neutral-800 outline-none"
            title="Police"
          >
            <option value="Segoe UI">Segoe UI</option>
            <option value="Georgia">Georgia</option>
            <option value="Arial">Arial</option>
            <option value="Times New Roman">Times New Roman</option>
            <option value="Courier New">Courier New</option>
            <option value="Comic Sans MS">Comic Sans MS</option>
          </select>

          <select
            value={fontSize}
            onChange={e => handleSizeChange(e.target.value)}
            className="bg-white border border-neutral-300 rounded-[2px] px-2 py-1 text-xs text-neutral-800 outline-none"
            title="Taille"
          >
            <option value="2">Petit</option>
            <option value="3">Normal</option>
            <option value="4">Moyen</option>
            <option value="5">Grand</option>
            <option value="6">Titre</option>
            <option value="7">Très grand</option>
          </select>
        </div>

        {/* Formatting B I U S */}
        <div className="flex items-center gap-0.5 pr-2 border-r border-neutral-300">
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('bold')}
            className={`p-1.5 rounded-[2px] transition-colors ${activeFormats.bold ? 'bg-[#0078d4] text-white' : 'text-neutral-700 hover:bg-neutral-200'}`}
            title="Gras"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('italic')}
            className={`p-1.5 rounded-[2px] transition-colors ${activeFormats.italic ? 'bg-[#0078d4] text-white' : 'text-neutral-700 hover:bg-neutral-200'}`}
            title="Italique"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('underline')}
            className={`p-1.5 rounded-[2px] transition-colors ${activeFormats.underline ? 'bg-[#0078d4] text-white' : 'text-neutral-700 hover:bg-neutral-200'}`}
            title="Souligné"
          >
            <Underline className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('strikeThrough')}
            className={`p-1.5 rounded-[2px] transition-colors ${activeFormats.strike ? 'bg-[#0078d4] text-white' : 'text-neutral-700 hover:bg-neutral-200'}`}
            title="Barré"
          >
            <Strikethrough className="w-4 h-4" />
          </button>
        </div>

        {/* Colors */}
        <div className="flex items-center gap-1.5 pr-2 border-r border-neutral-300">
          <label className="flex items-center gap-1 text-[11px] font-semibold text-neutral-600 cursor-pointer" title="Couleur du texte">
            <span>A</span>
            <input
              type="color"
              value={textColor}
              onChange={e => handleColorChange(e.target.value)}
              className="w-6 h-6 rounded-[2px] border border-neutral-300 bg-white cursor-pointer"
            />
          </label>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => handleHighlight(highlightColor)}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors flex items-center gap-1"
            title="Surligner en jaune"
          >
            <Highlighter className="w-4 h-4 text-[#ca8a04]" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('hiliteColor', 'transparent')}
            className="px-1.5 py-1 rounded-[2px] text-[10px] font-semibold text-neutral-600 hover:bg-neutral-200 transition-colors"
            title="Retirer le surlignage"
          >
            Sans
          </button>
        </div>

        {/* Alignment */}
        <div className="flex items-center gap-0.5 pr-2 border-r border-neutral-300">
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('justifyLeft')}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors"
            title="Aligner à gauche"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('justifyCenter')}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors"
            title="Centrer"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('justifyRight')}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors"
            title="Aligner à droite"
          >
            <AlignRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('justifyFull')}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors"
            title="Justifier"
          >
            <AlignJustify className="w-4 h-4" />
          </button>
        </div>

        {/* Lists & Clear */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('insertUnorderedList')}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors"
            title="Liste à puces"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('insertOrderedList')}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors"
            title="Liste numérotée"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={() => execCmd('removeFormat')}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-neutral-200 transition-colors"
            title="Effacer la mise en forme"
          >
            <RemoveFormatting className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClearDoc}
            className="p-1.5 rounded-[2px] text-neutral-700 hover:bg-red-50 hover:text-[#d13438] transition-colors"
            title="Vider la page"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Document Page Canvas */}
      <div className="flex-1 bg-[#e6e6e6] p-3 md:p-6 overflow-auto rounded-[2px] border border-neutral-300">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={updateStatsAndFormats}
          onKeyUp={updateStatsAndFormats}
          onMouseUp={updateStatsAndFormats}
          style={{ zoom: `${zoom}%`, fontFamily }}
          data-placeholder="Commencez à écrire votre document..."
          className="w-full max-w-4xl mx-auto min-h-[320px] bg-white p-6 md:p-10 border border-neutral-300 shadow-sm text-neutral-900 text-base leading-relaxed focus:outline-none [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 empty:before:content-[attr(data-placeholder)] empty:before:text-neutral-400"
        />
      </div>

      {/* Word Status Bar */}
      <div className="bg-[#f3f3f3] border border-neutral-300 rounded-[2px] px-3 py-1.5 flex flex-wrap items-center justify-between text-[11px] text-neutral-600 select-none">
        <div className="flex items-center gap-4 tabular-nums">
          <span>Mots : <strong className="text-neutral-900">{stats.words}</strong></span>
          <span>Caractères : <strong className="text-neutral-900">{stats.chars}</strong></span>
        </div>
        <div className="flex items-center gap-1.5">
          <span>Zoom :</span>
          {[85, 100, 120].map(z => (
            <button
              key={z}
              type="button"
              onClick={() => setZoom(z)}
              className={`px-1.5 py-0.5 rounded-[2px] tabular-nums ${zoom === z ? 'bg-[#2b579a] text-white font-semibold' : 'hover:bg-neutral-200'}`}
            >
              {z}%
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
