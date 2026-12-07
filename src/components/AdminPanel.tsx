import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, Timer, FileText, Table, Palette, Maximize2, Minimize2,
  Save, Trash2, Plus, Play, Download,
  Layout, Calculator, ArrowRight, Star, Sparkles, Loader2,
  Volume2, VolumeX, Pencil, Check, Type, MousePointer,
  Minus, Square, Copy, FolderOpen, Monitor, Bug
} from 'lucide-react';
import { MiniWord } from './office/MiniWord';
import { MiniExcel } from './office/MiniExcel';
import { MiniPaint } from './office/MiniPaint';

interface AdminPanelProps {
  onClose?: () => void;
}

type AdminTool = 'dashboard' | 'explorer' | 'timer' | 'word' | 'excel' | 'paint' | 'tools';

const WindowsLogo = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M2 4.5l8.5-1.2v8.1H2V4.5zm9.5-1.4L22 1.5v9.9H11.5V3.1zM2 12.6h8.5v8.1L2 19.5v-6.9zm9.5 0H22v9.9l-10.5-1.6v-8.3z" />
  </svg>
);

const TOOL_LABELS: Record<AdminTool, string> = {
  dashboard: 'Tableau de bord',
  explorer: 'Explorateur de fichiers — Archives',
  timer: 'Alarmes et horloge — Chronomètre',
  tools: 'Outils Pédagogiques',
  word: 'Word',
  excel: 'Excel',
  paint: 'Paint',
};

export const AdminPanel: React.FC<AdminPanelProps> = () => {
  const [activeTool, setActiveTool] = useState<AdminTool>('dashboard');
  const [selectedProfTool, setSelectedProfTool] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isMinimized, setIsMinimized] = useState(true);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isEditorFullscreen, setIsEditorFullscreen] = useState(false);
  const [showStartMenu, setShowStartMenu] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const handleAppFullscreen = (fullscreen: boolean) => {
    setIsEditorFullscreen(fullscreen);
    if (fullscreen) {
      setIsMaximized(true);
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const showStatus = (msg: string) => {
    setSaveStatus(msg);
    setTimeout(() => setSaveStatus(null), 3000);
  };

  // Timer State
  const [presetMinutes, setPresetMinutes] = useState(60);
  const [presetSeconds, setPresetSeconds] = useState(0);
  const [timerMinutes, setTimerMinutes] = useState(60);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [isTimerFullscreen, setIsTimerFullscreen] = useState(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [timerFinished, setTimerFinished] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const applyCustomTime = (mins: number, secs: number, stopIfRunning = false) => {
    const safeMins = Math.max(0, Math.min(999, Math.floor(mins)));
    const safeSecs = Math.max(0, Math.min(59, Math.floor(secs)));
    if (stopIfRunning) setIsTimerRunning(false);
    setTimerFinished(false);
    setTimerMinutes(safeMins);
    setTimerSeconds(safeSecs);
    setPresetMinutes(safeMins);
    setPresetSeconds(safeSecs);
  };

  const ensureAudioContext = () => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const playTimerAlarm = () => {
    if (!isSoundEnabled) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const nowTime = ctx.currentTime;
    const pattern = [
      { time: 0, freq: 880, dur: 0.14 },
      { time: 0.18, freq: 880, dur: 0.14 },
      { time: 0.36, freq: 1174.66, dur: 0.25 },
      { time: 0.85, freq: 880, dur: 0.14 },
      { time: 1.03, freq: 880, dur: 0.14 },
      { time: 1.21, freq: 1174.66, dur: 0.25 },
      { time: 1.7, freq: 880, dur: 0.14 },
      { time: 1.88, freq: 880, dur: 0.14 },
      { time: 2.06, freq: 1174.66, dur: 0.35 },
    ];

    pattern.forEach(({ time, freq, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, nowTime + time);

      gain.gain.setValueAtTime(0.0001, nowTime + time);
      gain.gain.exponentialRampToValueAtTime(0.35, nowTime + time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, nowTime + time + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(nowTime + time);
      osc.stop(nowTime + time + dur + 0.02);
    });
  };

  const toggleTimerRunning = () => {
    if (!isTimerRunning) {
      ensureAudioContext();
      if (timerMode === 'countdown' && timerMinutes === 0 && timerSeconds === 0) {
        return;
      }
      setTimerFinished(false);
    }
    setIsTimerRunning(prev => !prev);
  };

  useEffect(() => {
    if (!isTimerRunning) return;

    if (timerMode === 'countdown' && timerMinutes === 0 && timerSeconds === 0) {
      setIsTimerRunning(false);
      return;
    }

    const timeout = setTimeout(() => {
      if (timerMode === 'countdown') {
        if (timerSeconds === 0) {
          if (timerMinutes > 0) {
            setTimerMinutes(m => m - 1);
            setTimerSeconds(59);
          }
        } else {
          const nextSec = timerSeconds - 1;
          setTimerSeconds(nextSec);
          if (timerMinutes === 0 && nextSec === 0) {
            setIsTimerRunning(false);
            setTimerFinished(true);
            playTimerAlarm();
          }
        }
      } else {
        if (timerSeconds === 59) {
          setTimerMinutes(m => m + 1);
          setTimerSeconds(0);
        } else {
          setTimerSeconds(s => s + 1);
        }
      }
    }, 1000);

    return () => clearTimeout(timeout);
  }, [isTimerRunning, timerMode, timerMinutes, timerSeconds]);

  // Office State
  const [files, setFiles] = useState<{ id: string; name: string; type: string; content: any }[]>(() => {
    const saved = localStorage.getItem('admin_files');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentFile, setCurrentFile] = useState<any>(null);

  const [pendingSave, setPendingSave] = useState<{ type: 'word' | 'excel' | 'paint'; content: any } | null>(null);
  const [saveFileName, setSaveFileName] = useState('');
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState('');

  useEffect(() => {
    localStorage.setItem('admin_files', JSON.stringify(files));
  }, [files]);

  const requestSave = (type: 'word' | 'excel' | 'paint', content: any, defaultName?: string) => {
    const initialName = currentFile?.type === type ? currentFile.name : defaultName || '';
    setSaveFileName(initialName);
    setPendingSave({ type, content });
  };

  const confirmSave = () => {
    if (!pendingSave) return;
    const finalName = saveFileName.trim() || 'Sans titre';
    const { type, content } = pendingSave;

    if (currentFile && currentFile.type === type) {
      const updated = { ...currentFile, name: finalName, content };
      setFiles(prev => prev.map(f => (f.id === currentFile.id ? updated : f)));
      setCurrentFile(updated);
    } else {
      const newFile = { id: Date.now().toString(), name: finalName, type, content };
      setFiles(prev => [...prev, newFile]);
      setCurrentFile(newFile);
    }

    const msg =
      type === 'word'
        ? 'Document Word enregistré !'
        : type === 'excel'
          ? 'Tableur Excel enregistré !'
          : 'Dessin Paint enregistré !';
    showStatus(msg);
    setPendingSave(null);
    setSaveFileName('');
  };

  const startRenaming = (file: { id: string; name: string }) => {
    setRenamingFileId(file.id);
    setRenameInput(file.name);
  };

  const confirmRename = (fileId: string) => {
    const trimmed = renameInput.trim();
    if (!trimmed) {
      setRenamingFileId(null);
      return;
    }
    setFiles(prev => prev.map(f => (f.id === fileId ? { ...f, name: trimmed } : f)));
    if (currentFile?.id === fileId) {
      setCurrentFile((prev: any) => (prev ? { ...prev, name: trimmed } : prev));
    }
    setRenamingFileId(null);
    showStatus('Fichier renommé !');
  };

  const openFile = (file: any) => {
    setCurrentFile(file);
    setActiveTool(file.type as AdminTool);
    setIsMinimized(false);
    setIsEditorFullscreen(false);
    setShowStartMenu(false);
  };

  const navigateTool = (tool: AdminTool) => {
    setActiveTool(tool);
    setCurrentFile(null);
    setIsMinimized(false);
    setIsEditorFullscreen(false);
    setShowStartMenu(false);
  };

  const desktopShortcuts: { id: AdminTool; label: string; icon: React.ReactNode; bg: string }[] = [
    { id: 'dashboard', label: 'Panneau Admin', icon: <Monitor className="w-6 h-6 text-white" />, bg: 'bg-[#0078d4]' },
    { id: 'explorer', label: 'Archives', icon: <FolderOpen className="w-6 h-6 text-white" />, bg: 'bg-[#d99b26]' },
    { id: 'timer', label: 'Chronomètre', icon: <Timer className="w-6 h-6 text-white" />, bg: 'bg-[#0099bc]' },
    { id: 'tools', label: 'Outils Prof', icon: <Calculator className="w-6 h-6 text-white" />, bg: 'bg-[#4c4a48]' },
    { id: 'word', label: 'Word', icon: <FileText className="w-6 h-6 text-white" />, bg: 'bg-[#2b579a]' },
    { id: 'excel', label: 'Excel', icon: <Table className="w-6 h-6 text-white" />, bg: 'bg-[#217346]' },
    { id: 'paint', label: 'Paint', icon: <Palette className="w-6 h-6 text-white" />, bg: 'bg-[#744da9]' },
  ];

  const timeFormatted = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const dateFormatted = now.toLocaleDateString('fr-FR');

  return (
    <div
      onClick={() => { if (showStartMenu) setShowStartMenu(false); }}
      className="fixed inset-0 z-[200] win10-wallpaper flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Windows 10 Hero Rays */}
      <div className="absolute inset-0 win10-rays pointer-events-none" />

      {/* Desktop Shortcuts */}
      <div className="flex flex-col flex-wrap content-start gap-2 p-4 z-10 h-[calc(100vh-44px)] w-fit">
        {desktopShortcuts.map(item => (
          <button
            key={item.id}
            onClick={e => {
              e.stopPropagation();
              navigateTool(item.id);
            }}
            className="w-24 py-2.5 px-1.5 flex flex-col items-center gap-1.5 rounded-[2px] hover:bg-white/15 border border-transparent hover:border-white/25 transition-colors text-center group"
          >
            <div className={`w-11 h-11 ${item.bg} flex items-center justify-center shadow-md`}>
              {item.icon}
            </div>
            <span className="text-[11px] font-normal text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] leading-tight line-clamp-2">
              {item.label}
            </span>
          </button>
        ))}
      </div>

      {/* Main Windows 10 Application Window */}
      <AnimatePresence>
        {!isMinimized && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92, y: 40 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={e => e.stopPropagation()}
            className={`fixed flex flex-col overflow-hidden bg-white text-neutral-900 win10-window select-text ${
              isEditorFullscreen || isTimerFullscreen
                ? 'inset-0 z-[300] rounded-none'
                : isMaximized
                  ? 'inset-0 bottom-11 z-20 rounded-none'
                  : 'inset-0 bottom-11 z-20 md:inset-auto md:top-6 md:left-1/2 md:-translate-x-1/2 md:w-[92vw] md:max-w-6xl md:h-[calc(100vh-5.75rem)] rounded-none md:rounded-[2px]'
            }`}
          >
            {/* Windows 10 Title Bar */}
            <div className="h-9 bg-[#1f1f1f] text-white flex items-center justify-between pl-3 shrink-0 select-none border-b border-black/30">
              <div className="flex items-center gap-2.5 min-w-0">
                <WindowsLogo className="w-3.5 h-3.5 text-[#00bcf2] shrink-0" />
                <span className="text-xs font-normal text-neutral-200 truncate">
                  Panneau Administratif — {TOOL_LABELS[activeTool]}
                </span>
              </div>

              <div className="flex items-center h-full shrink-0">
                <button
                  onClick={() => setIsMinimized(true)}
                  title="Réduire"
                  className="w-11 h-full flex items-center justify-center text-neutral-300 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setIsMaximized(prev => !prev)}
                  title={isMaximized ? 'Niveau inférieur' : 'Agrandir'}
                  className="hidden md:flex w-11 h-full items-center justify-center text-neutral-300 hover:bg-white/10 hover:text-white transition-colors"
                >
                  {isMaximized ? <Copy className="w-3 h-3" /> : <Square className="w-3 h-3" />}
                </button>
                <button
                  onClick={() => setIsMinimized(true)}
                  title="Fermer la fenêtre"
                  className="w-11 h-full flex items-center justify-center text-neutral-300 hover:bg-[#e81123] hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 flex overflow-hidden relative">
              {/* Windows 10 Navigation Sidebar */}
              <aside className="w-60 bg-[#f3f3f3] border-r border-neutral-200 p-2 space-y-0.5 hidden md:flex flex-col overflow-y-auto shrink-0 select-none">
                <div className="px-3 py-2.5 mb-1">
                  <p className="text-xs font-semibold text-neutral-900">MathsPlay Admin</p>
                  <p className="text-[11px] text-neutral-500">Gestion pédagogique</p>
                </div>

                <SidebarBtn active={activeTool === 'dashboard'} icon={<Layout />} label="Tableau de bord" onClick={() => navigateTool('dashboard')} />
                <SidebarBtn active={activeTool === 'explorer'} icon={<FolderOpen />} label="Archives" onClick={() => navigateTool('explorer')} />
                <SidebarBtn active={activeTool === 'timer'} icon={<Timer />} label="Chronomètre" onClick={() => navigateTool('timer')} />
                <SidebarBtn active={activeTool === 'tools'} icon={<Plus />} label="Outils Prof" onClick={() => navigateTool('tools')} />

                <div className="pt-4 pb-1 px-3 text-[11px] font-semibold text-neutral-500 border-t border-neutral-200/80 mt-2">
                  Suite Office
                </div>
                <SidebarBtn active={activeTool === 'word'} icon={<FileText />} label="Word" onClick={() => navigateTool('word')} />
                <SidebarBtn active={activeTool === 'excel'} icon={<Table />} label="Excel" onClick={() => navigateTool('excel')} />
                <SidebarBtn active={activeTool === 'paint'} icon={<Palette />} label="Paint" onClick={() => navigateTool('paint')} />
              </aside>

              {/* Content Viewport */}
              <div className="flex-1 overflow-y-auto p-5 md:p-8 pb-16 md:pb-8 bg-white custom-scrollbar">
                {activeTool === 'dashboard' && (
                  <div className="space-y-6 max-w-5xl">
                    <div>
                      <h3 className="text-2xl font-semibold text-neutral-900">Tableau de bord</h3>
                      <p className="text-sm text-neutral-500 mt-0.5">Vue d'ensemble de vos outils et fichiers enregistrés</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <StatCard label="Fichiers stockés" value={files.length} icon={<Save className="text-[#0078d4]" />} />
                      <StatCard label="Temps du minuteur" value={`${timerMinutes}:${timerSeconds.toString().padStart(2, '0')}`} icon={<Timer className="text-[#0099bc]" />} />
                      <StatCard label="Modules disponibles" value="8" icon={<Layout className="text-[#217346]" />} />
                    </div>

                    {/* UPDATE 8 Windows 10 Feature Card */}
                    <div className="p-5 bg-[#f0f6fc] border border-[#0078d4]/25 rounded-[2px]">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-[#0078d4] text-white flex items-center justify-center rounded-[2px]">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-base font-semibold text-neutral-900">UPDATE 8</h4>
                            <p className="text-xs text-[#005a9e] font-medium">Nouveautés et améliorations récentes</p>
                          </div>
                        </div>
                        <button
                          onClick={() => navigateTool('timer')}
                          className="px-4 py-2 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded-[2px] text-xs font-semibold transition-colors flex items-center gap-2 w-fit whitespace-nowrap shrink-0"
                        >
                          Ouvrir le Minuteur <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="flex items-start gap-3 p-3.5 bg-white border border-neutral-200 rounded-[2px]">
                          <div className="p-2 bg-[#e8f4fd] text-[#0078d4] rounded-[2px] shrink-0">
                            <Timer className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-neutral-900 mb-0.5">Minuteur précis & sonnerie de fin</p>
                            <p className="text-xs text-neutral-600 leading-relaxed">Réglez les minutes et les secondes librement avec une alerte sonore automatique à 0:00 (et bouton Muet).</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 p-3.5 bg-white border border-neutral-200 rounded-[2px]">
                          <div className="p-2 bg-[#f3f3f3] text-neutral-800 rounded-[2px] shrink-0">
                            <MousePointer className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-neutral-900 mb-0.5">Curseur personnalisé</p>
                            <p className="text-xs text-neutral-600 leading-relaxed">Nouveau pointeur arrondi noir et blanc actif sur l'ensemble du bureau Windows 10.</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 p-3.5 bg-white border border-neutral-200 rounded-[2px]">
                          <div className="p-2 bg-[#eef7f0] text-[#217346] rounded-[2px] shrink-0">
                            <Pencil className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-neutral-900 mb-0.5">Nommage & renommage des fichiers</p>
                            <p className="text-xs text-neutral-600 leading-relaxed">Donnez un nom dès l'enregistrement dans Word, Excel ou Paint et renommez vos fichiers dans les Archives.</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 p-3.5 bg-white border border-neutral-200 rounded-[2px]">
                          <div className="p-2 bg-[#f4eefb] text-[#744da9] rounded-[2px] shrink-0">
                            <Type className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-neutral-900 mb-0.5">Suite Office & Paint enrichis</p>
                            <p className="text-xs text-neutral-600 leading-relaxed">Word (mise en forme, listes, export), Excel (formules =SOMME, barre fx, CSV) et Paint (gomme, formes, remplissage et texte).</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Archives Récentes */}
                    <div className="border border-neutral-200 rounded-[2px] bg-[#fafafa] p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-base font-semibold text-neutral-900">Archives Récentes</h4>
                        <button
                          onClick={() => navigateTool('explorer')}
                          className="text-xs font-medium text-[#0078d4] hover:underline"
                        >
                          Tout afficher
                        </button>
                      </div>
                      {files.length === 0 ? (
                        <p className="text-sm text-neutral-500 py-4">Aucun fichier enregistré pour le moment.</p>
                      ) : (
                        <div className="divide-y divide-neutral-200 border border-neutral-200 bg-white">
                          {files.map(f => (
                            <div key={f.id} className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-[#f5f9fd] transition-colors">
                              {renamingFileId === f.id ? (
                                <div className="flex items-center gap-2 flex-1">
                                  {f.type === 'word' ? <FileText className="w-4 h-4 text-[#2b579a] shrink-0" /> : f.type === 'excel' ? <Table className="w-4 h-4 text-[#217346] shrink-0" /> : <Palette className="w-4 h-4 text-[#744da9] shrink-0" />}
                                  <input
                                    type="text"
                                    value={renameInput}
                                    onChange={e => setRenameInput(e.target.value)}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter') confirmRename(f.id);
                                      if (e.key === 'Escape') setRenamingFileId(null);
                                    }}
                                    autoFocus
                                    className="flex-1 bg-white border border-[#0078d4] rounded-[2px] px-2.5 py-1 text-neutral-900 text-sm outline-none"
                                  />
                                  <button onClick={() => confirmRename(f.id)} className="text-[#217346] hover:bg-neutral-100 p-1.5 rounded-[2px]" title="Valider">
                                    <Check className="w-4 h-4" />
                                  </button>
                                  <button onClick={() => setRenamingFileId(null)} className="text-neutral-500 hover:bg-neutral-100 p-1.5 rounded-[2px]" title="Annuler">
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <button
                                    onClick={() => openFile(f)}
                                    className="flex items-center gap-3 flex-1 text-left min-w-0"
                                  >
                                    {f.type === 'word' ? <FileText className="w-4 h-4 text-[#2b579a] shrink-0" /> : f.type === 'excel' ? <Table className="w-4 h-4 text-[#217346] shrink-0" /> : <Palette className="w-4 h-4 text-[#744da9] shrink-0" />}
                                    <span className="text-sm font-medium text-neutral-800 hover:text-[#0078d4] truncate">{f.name}</span>
                                  </button>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button onClick={() => startRenaming(f)} className="text-neutral-500 hover:text-[#0078d4] hover:bg-neutral-100 p-1.5 rounded-[2px]" title="Renommer">
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => setFiles(files.filter(x => x.id !== f.id))} className="text-neutral-500 hover:text-[#d13438] hover:bg-red-50 p-1.5 rounded-[2px]" title="Supprimer">
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTool === 'explorer' && (
                  <div className="space-y-6 max-w-5xl">
                    <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                      <div>
                        <h3 className="text-2xl font-semibold text-neutral-900">Explorateur de fichiers</h3>
                        <p className="text-xs text-neutral-500 mt-0.5">Ce PC · Archives pédagogiques</p>
                      </div>
                      <span className="text-xs font-medium text-neutral-600 tabular-nums">
                        {files.length} élément{files.length > 1 ? 's' : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {files.length === 0 ? (
                        <div className="col-span-full py-16 text-center text-neutral-500 border border-dashed border-neutral-300 bg-[#fafafa] rounded-[2px]">
                          Ce dossier est vide. Enregistrez un document Word, Excel ou Paint pour le retrouver ici.
                        </div>
                      ) : (
                        files.map(f => (
                          <div key={f.id} className="bg-white border border-neutral-200 hover:border-[#0078d4] rounded-[2px] p-4 transition-colors flex flex-col">
                            <div className="flex items-center justify-between mb-4">
                              <div className={`p-2.5 rounded-[2px] ${
                                f.type === 'word'
                                  ? 'bg-[#e8eff8] text-[#2b579a]'
                                  : f.type === 'excel'
                                    ? 'bg-[#e7f3ec] text-[#217346]'
                                    : 'bg-[#f2ecf8] text-[#744da9]'
                              }`}>
                                {f.type === 'word' ? <FileText className="w-5 h-5" /> : f.type === 'excel' ? <Table className="w-5 h-5" /> : <Palette className="w-5 h-5" />}
                              </div>
                              <div className="flex items-center gap-1">
                                <button onClick={() => startRenaming(f)} className="text-neutral-500 hover:text-[#0078d4] hover:bg-neutral-100 p-1.5 rounded-[2px] transition-colors" title="Renommer">
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button onClick={() => setFiles(files.filter(x => x.id !== f.id))} className="text-neutral-500 hover:text-[#d13438] hover:bg-red-50 p-1.5 rounded-[2px] transition-colors" title="Supprimer">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {renamingFileId === f.id ? (
                              <div className="flex items-center gap-1.5 mb-2">
                                <input
                                  type="text"
                                  value={renameInput}
                                  onChange={e => setRenameInput(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') confirmRename(f.id);
                                    if (e.key === 'Escape') setRenamingFileId(null);
                                  }}
                                  autoFocus
                                  placeholder="Nouveau nom..."
                                  className="flex-1 min-w-0 bg-white border border-[#0078d4] rounded-[2px] px-2.5 py-1 text-neutral-900 font-medium text-sm outline-none"
                                />
                                <button onClick={() => confirmRename(f.id)} className="p-1.5 bg-[#e7f3ec] text-[#217346] hover:bg-[#d5ebde] rounded-[2px]" title="Valider">
                                  <Check className="w-4 h-4" />
                                </button>
                                <button onClick={() => setRenamingFileId(null)} className="p-1.5 bg-neutral-100 text-neutral-600 hover:bg-neutral-200 rounded-[2px]" title="Annuler">
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <h4 className="text-sm font-semibold text-neutral-900 mb-1 truncate">{f.name}</h4>
                            )}

                            <p className="text-xs text-neutral-500 mb-4">
                              {f.type === 'word' ? 'Document Word' : f.type === 'excel' ? 'Feuille Excel' : 'Image Paint'}
                            </p>

                            <button
                              onClick={() => openFile(f)}
                              className="w-full py-2 bg-[#f3f3f3] hover:bg-[#0078d4] text-neutral-800 hover:text-white border border-neutral-300 hover:border-[#0078d4] rounded-[2px] text-xs font-semibold transition-colors mt-auto"
                            >
                              Ouvrir le fichier
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {activeTool === 'timer' && (
                  <div className="max-w-md mx-auto text-center space-y-6 py-4">
                    <h3 className="text-2xl font-semibold text-neutral-900">Alarmes et horloge</h3>

                    <div className="flex justify-center gap-2 flex-wrap">
                      <button
                        onClick={() => { setTimerMode('countdown'); setIsTimerRunning(false); setTimerFinished(false); setTimerMinutes(presetMinutes); setTimerSeconds(presetSeconds); }}
                        className={`px-4 py-2 rounded-[2px] text-xs font-semibold border transition-colors ${timerMode === 'countdown' ? 'bg-[#0078d4] text-white border-[#0078d4]' : 'bg-[#f3f3f3] text-neutral-700 border-neutral-300 hover:bg-neutral-200'}`}
                      >
                        Minuteur
                      </button>
                      <button
                        onClick={() => { setTimerMode('stopwatch'); setIsTimerRunning(false); setTimerFinished(false); setTimerMinutes(0); setTimerSeconds(0); }}
                        className={`px-4 py-2 rounded-[2px] text-xs font-semibold border transition-colors ${timerMode === 'stopwatch' ? 'bg-[#0078d4] text-white border-[#0078d4]' : 'bg-[#f3f3f3] text-neutral-700 border-neutral-300 hover:bg-neutral-200'}`}
                      >
                        Chronomètre
                      </button>
                      <button
                        onClick={() => setIsSoundEnabled(prev => !prev)}
                        title={isSoundEnabled ? 'Son activé' : 'Son désactivé'}
                        className={`px-3 py-2 rounded-[2px] text-xs font-semibold border transition-colors flex items-center gap-1.5 ${isSoundEnabled ? 'bg-[#e7f3ec] text-[#217346] border-[#217346]/30' : 'bg-[#f3f3f3] text-neutral-600 border-neutral-300'}`}
                      >
                        {isSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                        {isSoundEnabled ? 'Son activé' : 'Muet'}
                      </button>
                    </div>

                    <div className={`text-7xl md:text-8xl font-mono font-bold tracking-tight tabular-nums py-2 ${timerFinished ? 'text-[#d13438] animate-pulse' : 'text-[#0078d4]'}`}>
                      {timerMinutes}:{timerSeconds.toString().padStart(2, '0')}
                    </div>
                    {timerFinished && (
                      <p className="text-sm font-semibold text-[#d13438]">Temps écoulé !</p>
                    )}

                    {timerMode === 'countdown' && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-[#fafafa] border border-neutral-300 rounded-[2px] p-3 flex flex-col items-center">
                          <label className="text-[11px] font-semibold text-neutral-500 mb-1">Minutes</label>
                          <input
                            type="number"
                            min={0}
                            max={999}
                            value={timerMinutes}
                            onChange={e => applyCustomTime(parseInt(e.target.value) || 0, timerSeconds)}
                            className="w-full bg-white border border-neutral-300 focus:border-[#0078d4] rounded-[2px] py-1 text-neutral-900 text-center text-2xl font-mono font-bold tabular-nums outline-none"
                          />
                        </div>
                        <div className="bg-[#fafafa] border border-neutral-300 rounded-[2px] p-3 flex flex-col items-center">
                          <label className="text-[11px] font-semibold text-neutral-500 mb-1">Secondes</label>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            value={timerSeconds}
                            onChange={e => applyCustomTime(timerMinutes, parseInt(e.target.value) || 0)}
                            className="w-full bg-white border border-neutral-300 focus:border-[#0078d4] rounded-[2px] py-1 text-neutral-900 text-center text-2xl font-mono font-bold tabular-nums outline-none"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button
                        onClick={toggleTimerRunning}
                        className={`flex-1 rounded-[2px] font-semibold text-white transition-colors py-3 ${isTimerRunning ? 'bg-[#d13438] hover:bg-[#b52b2f]' : 'bg-[#0078d4] hover:bg-[#106ebe]'}`}
                      >
                        {isTimerRunning ? 'Arrêter' : 'Démarrer'}
                      </button>
                      <button
                        onClick={() => {
                          setIsTimerRunning(false);
                          setTimerFinished(false);
                          setTimerMinutes(timerMode === 'countdown' ? presetMinutes : 0);
                          setTimerSeconds(timerMode === 'countdown' ? presetSeconds : 0);
                        }}
                        className="bg-[#f3f3f3] hover:bg-neutral-200 border border-neutral-300 text-neutral-800 px-6 rounded-[2px] font-semibold transition-colors"
                      >
                        Réinitialiser
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setIsTimerFullscreen(true);
                        handleAppFullscreen(true);
                      }}
                      className="w-full py-3 bg-white hover:bg-[#f5f9fd] text-[#0078d4] border border-[#0078d4] transition-colors rounded-[2px] font-semibold flex items-center justify-center gap-2 text-sm"
                    >
                      <Maximize2 className="w-4 h-4" /> Mode Plein Écran
                    </button>
                  </div>
                )}

                <AnimatePresence>
                  {isTimerFullscreen && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 z-[300] bg-[#0a1929] flex flex-col items-center justify-center p-6 md:p-12 text-center text-white"
                    >
                      <div className="absolute top-6 right-6 flex items-center gap-2">
                        <button
                          onClick={() => setIsSoundEnabled(prev => !prev)}
                          title={isSoundEnabled ? 'Son activé' : 'Son désactivé'}
                          className={`p-3 rounded-[2px] transition-colors border flex items-center gap-2 text-xs font-semibold ${isSoundEnabled ? 'bg-[#217346] text-white border-[#217346]' : 'bg-white/10 text-neutral-300 border-white/20'}`}
                        >
                          {isSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => {
                            setIsTimerFullscreen(false);
                            handleAppFullscreen(false);
                          }}
                          className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-[2px] transition-colors border border-white/20 flex items-center gap-2 text-xs font-semibold"
                        >
                          <Minimize2 className="w-4 h-4" /> Quitter Plein Écran
                        </button>
                      </div>

                      <div className="mb-4">
                        <span className="text-sm md:text-xl font-semibold tracking-[0.2em] uppercase text-[#38bdf8]">
                          {timerMode === 'countdown' ? 'Minuteur Classe' : 'Chronomètre Classe'}
                        </span>
                      </div>

                      <div
                        onClick={toggleTimerRunning}
                        className={`cursor-pointer select-none text-[15vw] md:text-[18vw] font-mono font-bold tabular-nums transition-colors tracking-tight leading-none my-6 ${timerFinished ? 'text-[#f87171] animate-pulse' : 'text-white hover:text-[#38bdf8]'}`}
                      >
                        {timerMinutes}:{timerSeconds.toString().padStart(2, '0')}
                      </div>

                      <div className="max-w-2xl w-full flex flex-col gap-4 justify-center items-center">
                        {timerMode === 'countdown' && !isTimerRunning && (
                          <div className="flex flex-wrap items-center justify-center gap-3 bg-white/10 border border-white/15 rounded-[2px] p-3">
                            <span className="text-neutral-300 text-xs font-semibold px-1">Ajuster :</span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={0}
                                max={999}
                                value={timerMinutes}
                                onChange={e => applyCustomTime(parseInt(e.target.value) || 0, timerSeconds)}
                                className="w-20 bg-[#07111c] border border-white/20 text-white font-mono font-bold rounded-[2px] p-2 text-center text-xl outline-none focus:border-[#0078d4]"
                              />
                              <span className="text-neutral-300 text-xs font-semibold">min</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={0}
                                max={59}
                                value={timerSeconds}
                                onChange={e => applyCustomTime(timerMinutes, parseInt(e.target.value) || 0)}
                                className="w-20 bg-[#07111c] border border-white/20 text-white font-mono font-bold rounded-[2px] p-2 text-center text-xl outline-none focus:border-[#0078d4]"
                              />
                              <span className="text-neutral-300 text-xs font-semibold">sec</span>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center w-full">
                          <button
                            onClick={toggleTimerRunning}
                            className={`px-8 py-4 rounded-[2px] font-semibold text-white text-base transition-colors w-full sm:w-48 ${isTimerRunning ? 'bg-[#d13438] hover:bg-[#b52b2f]' : 'bg-[#0078d4] hover:bg-[#106ebe]'}`}
                          >
                            {isTimerRunning ? 'Arrêter' : 'Démarrer'}
                          </button>

                          <button
                            onClick={() => {
                              setIsTimerRunning(false);
                              setTimerFinished(false);
                              setTimerMinutes(timerMode === 'countdown' ? presetMinutes : 0);
                              setTimerSeconds(timerMode === 'countdown' ? presetSeconds : 0);
                            }}
                            className="px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-[2px] font-semibold text-base transition-colors w-full sm:w-36"
                          >
                            Réinitialiser
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {activeTool === 'tools' && (
                  <ProfToolContent
                    selectedProfTool={selectedProfTool}
                    setSelectedProfTool={setSelectedProfTool}
                    onSave={(content: string, name?: string) => {
                      requestSave('word', content, name);
                    }}
                  />
                )}

                {activeTool === 'word' && (
                  <MiniWord
                    initialContent={currentFile?.type === 'word' ? currentFile.content : ''}
                    onSave={(content: any) => requestSave('word', content)}
                    onFullscreenChange={handleAppFullscreen}
                  />
                )}
                {activeTool === 'excel' && (
                  <MiniExcel
                    initialContent={currentFile?.type === 'excel' ? currentFile.content : null}
                    onSave={(content: any) => requestSave('excel', content)}
                    onFullscreenChange={handleAppFullscreen}
                  />
                )}
                {activeTool === 'paint' && (
                  <MiniPaint
                    initialContent={currentFile?.type === 'paint' ? currentFile.content : null}
                    onSave={(content: any) => requestSave('paint', content)}
                    onFullscreenChange={handleAppFullscreen}
                  />
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Windows 10 Start Menu */}
      <AnimatePresence>
        {showStartMenu && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.14 }}
            onClick={e => e.stopPropagation()}
            className="fixed bottom-11 left-0 z-[260] w-full sm:w-[480px] win10-acrylic-dark border-t border-r border-white/15 text-white shadow-2xl p-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-neutral-400 px-2 pb-1">Applications</p>
                {desktopShortcuts.map(item => (
                  <button
                    key={item.id}
                    onClick={() => navigateTool(item.id)}
                    className="w-full flex items-center gap-3 px-2 py-2 hover:bg-white/10 transition-colors text-left"
                  >
                    <div className={`w-7 h-7 ${item.bg} flex items-center justify-center shrink-0`}>
                      {React.cloneElement(item.icon as React.ReactElement<any>, { className: 'w-4 h-4 text-white' })}
                    </div>
                    <span className="text-xs font-normal text-neutral-100">{item.label}</span>
                  </button>
                ))}
              </div>

              <div>
                <p className="text-[11px] font-semibold text-neutral-400 pb-2">Tuiles rapides</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'dashboard' as AdminTool, label: 'Tableau de bord', bg: 'bg-[#0078d4]', icon: <Layout className="w-5 h-5" /> },
                    { id: 'explorer' as AdminTool, label: 'Archives', bg: 'bg-[#d99b26]', icon: <FolderOpen className="w-5 h-5" /> },
                    { id: 'timer' as AdminTool, label: 'Chronomètre', bg: 'bg-[#0099bc]', icon: <Timer className="w-5 h-5" /> },
                    { id: 'word' as AdminTool, label: 'Word', bg: 'bg-[#2b579a]', icon: <FileText className="w-5 h-5" /> },
                    { id: 'excel' as AdminTool, label: 'Excel', bg: 'bg-[#217346]', icon: <Table className="w-5 h-5" /> },
                    { id: 'paint' as AdminTool, label: 'Paint', bg: 'bg-[#744da9]', icon: <Palette className="w-5 h-5" /> },
                  ].map(tile => (
                    <button
                      key={tile.id}
                      onClick={() => navigateTool(tile.id)}
                      className={`${tile.bg} hover:brightness-110 p-3 h-20 flex flex-col justify-between text-left transition-all border border-white/10`}
                    >
                      {tile.icon}
                      <span className="text-[11px] font-medium text-white truncate">{tile.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Windows 10 Taskbar */}
      <div
        onClick={e => e.stopPropagation()}
        className="fixed bottom-0 left-0 right-0 h-11 z-[250] bg-[#101010]/95 backdrop-blur-md border-t border-white/10 text-white flex items-center justify-between select-none"
      >
        <div className="flex items-center h-full overflow-x-auto">
          {/* Start Button */}
          <button
            onClick={() => setShowStartMenu(prev => !prev)}
            title="Démarrer"
            className={`w-12 h-full flex items-center justify-center transition-colors shrink-0 ${
              showStartMenu ? 'bg-white/15 text-[#38bdf8]' : 'hover:bg-white/10 hover:text-[#38bdf8]'
            }`}
          >
            <WindowsLogo className="w-4 h-4" />
          </button>

          {/* Main App Taskbar Item */}
          <button
            onClick={() => { setIsMinimized(prev => !prev); setShowStartMenu(false); }}
            className={`h-full px-3 flex items-center gap-2 border-b-2 transition-colors shrink-0 ${
              !isMinimized
                ? 'bg-white/15 border-[#0078d4] text-white'
                : 'border-white/40 text-neutral-300 hover:bg-white/10'
            }`}
          >
            <Monitor className="w-4 h-4 text-[#38bdf8]" />
            <span className="text-xs font-normal hidden sm:inline">Panneau Admin</span>
          </button>

          {/* Quick Taskbar Shortcuts */}
          <div className="flex items-center h-full border-l border-white/10">
            {[
              { id: 'explorer' as AdminTool, title: 'Archives', icon: <FolderOpen className="w-4 h-4 text-[#f5b942]" /> },
              { id: 'timer' as AdminTool, title: 'Chronomètre', icon: <Timer className="w-4 h-4 text-[#38bdf8]" /> },
              { id: 'tools' as AdminTool, title: 'Outils Prof', icon: <Calculator className="w-4 h-4 text-neutral-200" /> },
              { id: 'word' as AdminTool, title: 'Word', icon: <FileText className="w-4 h-4 text-[#5b9bd5]" /> },
              { id: 'excel' as AdminTool, title: 'Excel', icon: <Table className="w-4 h-4 text-[#43a047]" /> },
              { id: 'paint' as AdminTool, title: 'Paint', icon: <Palette className="w-4 h-4 text-[#b388ff]" /> },
            ].map(item => (
              <button
                key={item.id}
                onClick={() => navigateTool(item.id)}
                title={item.title}
                className={`w-11 h-full flex items-center justify-center border-b-2 transition-colors shrink-0 ${
                  !isMinimized && activeTool === item.id
                    ? 'bg-white/12 border-[#0078d4]'
                    : 'border-transparent hover:bg-white/10'
                }`}
              >
                {item.icon}
              </button>
            ))}
          </div>
        </div>

        {/* System Tray */}
        <div className="flex items-center h-full shrink-0">
          <a
            href="mailto:mathsplay@proton.me?subject=Signalement%20de%20bug%20-%20MathsPlay"
            title="Signaler un bug à mathsplay@proton.me"
            className="h-full px-3 flex items-center gap-1.5 hover:bg-white/10 text-neutral-200 hover:text-white border-r border-white/10 transition-colors text-xs whitespace-nowrap"
          >
            <Bug className="w-3.5 h-3.5 text-[#f87171] shrink-0" />
            <span>Signaler un bug</span>
          </a>

          <button
            onClick={() => setIsSoundEnabled(prev => !prev)}
            title={isSoundEnabled ? 'Son activé' : 'Son désactivé'}
            className="h-full px-2.5 flex items-center justify-center hover:bg-white/10 text-neutral-200 transition-colors"
          >
            {isSoundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-neutral-400" />}
          </button>

          <div className="px-3 h-full flex flex-col items-end justify-center text-[11px] leading-tight tabular-nums text-neutral-100 hover:bg-white/10 transition-colors">
            <span>{timeFormatted}</span>
            <span className="text-[10px] text-neutral-300">{dateFormatted}</span>
          </div>

          <button
            onClick={() => setIsMinimized(prev => !prev)}
            title="Afficher le bureau"
            className="w-2 h-full border-l border-white/15 hover:bg-white/20 transition-colors"
          />
        </div>
      </div>

      {/* Save File Name Modal (Windows 10 Dialog) */}
      <AnimatePresence>
        {pendingSave && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={e => e.stopPropagation()}
            className="fixed inset-0 z-[350] bg-black/45 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.96 }}
              className="bg-white border border-neutral-400 rounded-[2px] max-w-md w-full shadow-2xl overflow-hidden text-neutral-900"
            >
              <div className="h-9 bg-[#f3f3f3] border-b border-neutral-200 px-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-neutral-800">
                  {pendingSave.type === 'word' ? <FileText className="w-4 h-4 text-[#2b579a]" /> : pendingSave.type === 'excel' ? <Table className="w-4 h-4 text-[#217346]" /> : <Palette className="w-4 h-4 text-[#744da9]" />}
                  Enregistrer sous — {pendingSave.type === 'word' ? 'Word' : pendingSave.type === 'excel' ? 'Excel' : 'Paint'}
                </div>
                <button
                  onClick={() => setPendingSave(null)}
                  className="p-1.5 hover:bg-[#e81123] hover:text-white text-neutral-600 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-neutral-700 block">Nom du fichier</label>
                  <input
                    type="text"
                    value={saveFileName}
                    onChange={e => setSaveFileName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') confirmSave();
                      if (e.key === 'Escape') setPendingSave(null);
                    }}
                    placeholder="Ex: Cours géométrie, Exercices..."
                    autoFocus
                    className="w-full bg-white border border-neutral-400 focus:border-[#0078d4] rounded-[2px] px-3 py-2 text-sm text-neutral-900 outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={confirmSave}
                    className="px-5 py-2 bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-semibold rounded-[2px] flex items-center gap-1.5 transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" /> Enregistrer
                  </button>
                  <button
                    onClick={() => setPendingSave(null)}
                    className="px-5 py-2 bg-[#e1e1e1] hover:bg-[#d1d1d1] text-neutral-900 text-xs font-semibold rounded-[2px] transition-colors"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Windows 10 Toast Notification */}
      <AnimatePresence>
        {saveStatus && (
          <motion.div
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            className="fixed bottom-14 right-4 bg-[#1f1f1f] border border-white/15 text-white px-5 py-3 rounded-[2px] text-sm font-medium shadow-2xl z-[360] flex items-center gap-2.5"
          >
            <Save className="w-4 h-4 text-[#38bdf8]" /> {saveStatus}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const SidebarBtn = ({ active, icon, label, onClick }: any) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[2px] transition-colors relative text-left ${
      active
        ? 'bg-[#0078d4]/12 text-neutral-900 font-semibold'
        : 'text-neutral-700 hover:bg-black/5 font-normal'
    }`}
  >
    {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] bg-[#0078d4]" />}
    {React.cloneElement(icon, { className: `w-4 h-4 shrink-0 ${active ? 'text-[#0078d4]' : 'text-neutral-600'}` })}
    <span className="text-sm truncate">{label}</span>
  </button>
);

const StatCard = ({ label, value, icon }: any) => (
  <div className="bg-[#fafafa] border border-neutral-200 p-4 rounded-[2px]">
    <div className="flex items-center justify-between mb-1.5">
      <span className="text-xs font-medium text-neutral-600">{label}</span>
      {React.cloneElement(icon as any, { className: 'w-4 h-4' })}
    </div>
    <div className="text-2xl font-semibold text-neutral-900 tabular-nums">{value}</div>
  </div>
);

// --- PROF TOOLS CONTENT ---

const ProfToolContent = ({ selectedProfTool, setSelectedProfTool, onSave }: any) => {
  const [content, setContent] = useState('');
  const [input, setInput] = useState('');

  const toolTemplates: Record<string, string> = {
    'Générateur de Devoirs': 'DEVOIR MAISON : [Sujet]\n\nExercice 1 : Calculs de base\n...\nExercice 2 : Problème de géométrie\n...\nExercice 3 : Raisonnement logique\n...',
    "Banque d'Exercices": "SÉRIE D'EXERCICES : [Sujet]\n\nNiveau Facile :\n1. ...\n2. ...\n\nNiveau Moyen :\n1. ...\n2. ...\n\nNiveau Difficile :\n1. ...",
    'Planificateur de Cours': "SÉQUENCE PÉDAGOGIQUE : [Sujet]\n\nObjectifs :\n- ...\n- ...\n\nDéroulement :\n1. Introduction (10 min)\n2. Activité de découverte (20 min)\n3. Institutionnalisation (15 min)\n4. Exercices d'application (10 min)",
    'Générateur de QCM': 'QCM : [Sujet]\n\nQuestion 1 : ...\nA) ... B) ... C) ...\n\nQuestion 2 : ...\nA) ... B) ... C) ...',
  };

  const handleAction = () => {
    const template = toolTemplates[selectedProfTool] || 'Modèle de document pour : ' + selectedProfTool + '\n\n[Contenu à personnaliser ici]';
    setContent(template.replace('[Sujet]', input || 'Sujet non défini'));
  };

  const renderTool = () => {
    if (selectedProfTool === 'Calculatrice') return <QuantumCalculator />;
    if (selectedProfTool === 'Convertisseur') return <UnitConverter />;
    if (selectedProfTool === 'Gestion des Notes') return <GradeManager />;
    if (selectedProfTool === 'Gestion des Groupes') return <GroupGenerator />;
    if (selectedProfTool === 'Roue de la Fortune') return <WheelOfFortune />;

    return (
      <div className="space-y-4">
        <div className="bg-[#fafafa] border border-neutral-200 p-5 rounded-[2px]">
          <p className="text-neutral-600 mb-4 text-sm">Utilisez cet outil pour générer du contenu pédagogique personnalisé.</p>
          <div className="flex flex-col md:flex-row gap-3">
            <input
              type="text"
              placeholder="Détails (ex: Chapitre, Difficulté, Thème...)"
              value={input}
              onChange={e => setInput(e.target.value)}
              className="flex-1 bg-white border border-neutral-300 focus:border-[#0078d4] rounded-[2px] p-3 text-neutral-900 outline-none text-sm"
            />
            <button
              onClick={handleAction}
              className="bg-[#0078d4] hover:bg-[#106ebe] text-white px-6 py-2.5 rounded-[2px] font-semibold flex items-center justify-center gap-2 transition-colors text-sm"
            >
              <Play className="w-4 h-4" /> Générer
            </button>
          </div>
        </div>

        {content && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            <div className="flex justify-end">
              <button
                onClick={() => onSave(content, selectedProfTool)}
                className="bg-[#217346] hover:bg-[#1b5e39] text-white px-5 py-2 rounded-[2px] font-semibold flex items-center gap-2 text-sm transition-colors"
              >
                <Save className="w-4 h-4" /> Enregistrer le résultat
              </button>
            </div>
            <div className="bg-white border border-neutral-200 p-6 rounded-[2px] whitespace-pre-wrap text-neutral-800 leading-relaxed text-sm">
              {content}
            </div>
          </motion.div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex items-center justify-between shrink-0 border-b border-neutral-200 pb-4">
        <h3 className="text-2xl font-semibold text-neutral-900">
          {selectedProfTool ? (
            <button onClick={() => setSelectedProfTool(null)} className="flex items-center gap-2 hover:text-[#0078d4] transition-colors">
              <ArrowRight className="w-5 h-5 rotate-180" /> {selectedProfTool}
            </button>
          ) : (
            'Outils Pédagogiques'
          )}
        </h3>
        {selectedProfTool && (
          <button onClick={() => setSelectedProfTool(null)} className="text-[#0078d4] hover:underline text-xs font-semibold">
            Retour à la liste
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
        {!selectedProfTool ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 pb-6">
            {[
              { name: 'Calculatrice', desc: 'Calculatrice scientifique Windows', icon: <Calculator /> },
              { name: 'Convertisseur', desc: 'Unités de longueur métriques', icon: <ArrowRight /> },
              { name: 'Gestion des Notes', desc: 'Moyenne, min et max de classe', icon: <Star /> },
              { name: 'Gestion des Groupes', desc: 'Répartition aléatoire des élèves', icon: <Layout /> },
              { name: 'Roue de la Fortune', desc: 'Tirage au sort visuel', icon: <Sparkles /> },
            ].map((tool, i) => (
              <button
                key={i}
                onClick={() => setSelectedProfTool(tool.name)}
                className="bg-[#fafafa] hover:bg-[#f0f6fc] border border-neutral-200 hover:border-[#0078d4] p-5 rounded-[2px] transition-colors text-left group"
              >
                <div className="bg-[#0078d4]/10 text-[#0078d4] p-2.5 rounded-[2px] w-fit mb-3 group-hover:bg-[#0078d4] group-hover:text-white transition-colors">
                  {React.cloneElement(tool.icon as any, { className: 'w-5 h-5' })}
                </div>
                <p className="text-neutral-900 font-semibold text-sm mb-1">{tool.name}</p>
                <p className="text-neutral-500 text-xs">{tool.desc}</p>
              </button>
            ))}
          </div>
        ) : (
          renderTool()
        )}
      </div>
    </div>
  );
};

const QuantumCalculator = () => {
  const [display, setDisplay] = useState('');
  const [isCalculating, setIsCalculating] = useState(false);
  const buttons = [
    '7', '8', '9', '/', 'sin',
    '4', '5', '6', '*', 'cos',
    '1', '2', '3', '-', 'tan',
    '0', '.', '=', '+', 'sqrt',
    'C', '(', ')', '^', 'log',
  ];

  const handleBtn = (btn: string) => {
    if (btn === '=') {
      setIsCalculating(true);
      setTimeout(() => {
        try {
          const res = eval(
            display
              .replace(/sqrt/g, 'Math.sqrt')
              .replace(/sin/g, 'Math.sin')
              .replace(/cos/g, 'Math.cos')
              .replace(/tan/g, 'Math.tan')
              .replace(/log/g, 'Math.log10')
              .replace(/\^/g, '**')
          );
          setDisplay(res.toString());
        } catch {
          setDisplay('Erreur');
        } finally {
          setIsCalculating(false);
        }
      }, 250);
    } else if (btn === 'C') {
      setDisplay('');
    } else {
      setDisplay(display + btn);
    }
  };

  return (
    <div className="max-w-sm mx-auto bg-[#f3f3f3] border border-neutral-300 p-4 rounded-[2px]">
      <div className="text-xs font-semibold text-neutral-600 mb-2">Scientifique</div>
      <div className="bg-white border border-neutral-300 p-4 rounded-[2px] mb-3 text-right text-2xl md:text-3xl font-mono font-bold text-neutral-900 tabular-nums overflow-hidden h-16 flex items-center justify-end relative">
        {isCalculating && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#0078d4]" />
          </div>
        )}
        {display || '0'}
      </div>
      <div className="grid grid-cols-5 gap-1">
        {buttons.map(btn => {
          const isDigit = /^[0-9.]$/.test(btn);
          return (
            <button
              key={btn}
              onClick={() => handleBtn(btn)}
              className={`py-3 rounded-[2px] font-semibold transition-colors text-xs md:text-sm border ${
                btn === '='
                  ? 'bg-[#0078d4] hover:bg-[#106ebe] text-white border-[#0078d4]'
                  : btn === 'C'
                    ? 'bg-[#e81123] hover:bg-[#c50f1f] text-white border-[#e81123]'
                    : isDigit
                      ? 'bg-white hover:bg-neutral-100 text-neutral-900 border-neutral-200'
                      : 'bg-[#e6e6e6] hover:bg-[#dcdcdc] text-neutral-800 border-neutral-300'
              }`}
            >
              {btn}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const UnitConverter = () => {
  const [value, setValue] = useState('1');
  const [fromUnit, setFromUnit] = useState('m');
  const [toUnit, setToUnit] = useState('cm');
  const [result, setResult] = useState<number | null>(null);

  const units: Record<string, number> = {
    mm: 0.001, cm: 0.01, dm: 0.1, m: 1, dam: 10, hm: 100, km: 1000,
  };

  const convert = () => {
    const val = parseFloat(value);
    if (isNaN(val)) return;
    setResult((val * units[fromUnit]) / units[toUnit]);
  };

  return (
    <div className="max-w-xl mx-auto bg-[#fafafa] border border-neutral-200 p-6 rounded-[2px] space-y-5">
      <h4 className="text-lg font-semibold text-neutral-900">Convertisseur de Longueurs</h4>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-neutral-600">Valeur</label>
          <input type="number" value={value} onChange={e => setValue(e.target.value)} className="w-full bg-white border border-neutral-300 focus:border-[#0078d4] rounded-[2px] p-2.5 text-neutral-900 text-sm outline-none tabular-nums" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-neutral-600">De</label>
          <select value={fromUnit} onChange={e => setFromUnit(e.target.value)} className="w-full bg-white border border-neutral-300 rounded-[2px] p-2.5 text-neutral-900 text-sm outline-none">
            {Object.keys(units).map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-neutral-600">Vers</label>
          <select value={toUnit} onChange={e => setToUnit(e.target.value)} className="w-full bg-white border border-neutral-300 rounded-[2px] p-2.5 text-neutral-900 text-sm outline-none">
            {Object.keys(units).map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
      </div>
      <button onClick={convert} className="w-full py-2.5 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded-[2px] font-semibold transition-colors text-sm">
        Convertir
      </button>
      {result !== null && (
        <div className="p-4 bg-[#f0f6fc] border border-[#0078d4]/30 rounded-[2px] text-center">
          <p className="text-neutral-600 text-xs mb-1">Résultat :</p>
          <p className="text-2xl font-semibold text-neutral-900 tabular-nums">{result} {toUnit}</p>
        </div>
      )}
    </div>
  );
};

const GradeManager = () => {
  const [grades, setGrades] = useState<number[]>([]);
  const [newGrade, setNewGrade] = useState('');

  const addGrade = () => {
    const val = parseFloat(newGrade);
    if (!isNaN(val) && val >= 0 && val <= 20) {
      setGrades([...grades, val]);
      setNewGrade('');
    }
  };

  const average = grades.length > 0 ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(2) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-[#fafafa] border border-neutral-200 p-5 rounded-[2px]">
        <h4 className="text-base font-semibold text-neutral-900 mb-4">Saisie des Notes (/20)</h4>
        <div className="flex gap-2 mb-4">
          <input type="number" value={newGrade} onChange={e => setNewGrade(e.target.value)} onKeyDown={e => e.key === 'Enter' && addGrade()} placeholder="Note..." className="flex-1 bg-white border border-neutral-300 focus:border-[#0078d4] rounded-[2px] p-2.5 text-neutral-900 text-sm outline-none" />
          <button onClick={addGrade} className="bg-[#0078d4] hover:bg-[#106ebe] px-3 rounded-[2px] text-white"><Plus className="w-4 h-4" /></button>
        </div>
        <div className="flex flex-wrap gap-2">
          {grades.map((g, i) => (
            <div key={i} className="bg-white border border-neutral-300 px-3 py-1 rounded-[2px] text-xs font-medium text-neutral-800 flex items-center gap-2 tabular-nums">
              {g} <button onClick={() => setGrades(grades.filter((_, idx) => idx !== i))} className="text-[#d13438] font-bold">×</button>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-[#fafafa] border border-neutral-200 p-6 rounded-[2px] flex flex-col items-center justify-center text-center">
        <div className="text-5xl font-semibold text-[#0078d4] mb-1 tabular-nums">{average}</div>
        <p className="text-neutral-500 text-xs font-medium">Moyenne de la Classe</p>
        <div className="mt-5 w-full grid grid-cols-2 gap-3">
          <div className="p-3 bg-white border border-neutral-200 rounded-[2px]">
            <div className="text-xs text-neutral-500 mb-1">Max</div>
            <div className="text-lg text-neutral-900 font-semibold tabular-nums">{grades.length > 0 ? Math.max(...grades) : '-'}</div>
          </div>
          <div className="p-3 bg-white border border-neutral-200 rounded-[2px]">
            <div className="text-xs text-neutral-500 mb-1">Min</div>
            <div className="text-lg text-neutral-900 font-semibold tabular-nums">{grades.length > 0 ? Math.min(...grades) : '-'}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

const GroupGenerator = () => {
  const [students, setStudents] = useState<string[]>([]);
  const [newStudent, setNewStudent] = useState('');
  const [groupSize, setGroupSize] = useState(4);
  const [groups, setGroups] = useState<string[][]>([]);

  const addStudent = () => {
    if (newStudent.trim()) {
      setStudents([...students, newStudent.trim()]);
      setNewStudent('');
    }
  };

  const generateGroups = () => {
    const shuffled = [...students].sort(() => Math.random() - 0.5);
    const newGroups = [];
    for (let i = 0; i < shuffled.length; i += groupSize) {
      newGroups.push(shuffled.slice(i, i + groupSize));
    }
    setGroups(newGroups);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#fafafa] border border-neutral-200 p-6 rounded-[2px]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-base font-semibold text-neutral-900 mb-4">Liste des Élèves</h4>
            <div className="flex gap-2 mb-4">
              <input type="text" value={newStudent} onChange={e => setNewStudent(e.target.value)} onKeyDown={e => e.key === 'Enter' && addStudent()} placeholder="Nom de l'élève..." className="flex-1 bg-white border border-neutral-300 focus:border-[#0078d4] rounded-[2px] p-2.5 text-neutral-900 text-sm outline-none" />
              <button onClick={addStudent} className="bg-[#0078d4] hover:bg-[#106ebe] px-3 rounded-[2px] text-white"><Plus className="w-4 h-4" /></button>
            </div>
            <div className="flex flex-wrap gap-2">
              {students.map((s, i) => <div key={i} className="bg-white border border-neutral-300 px-3 py-1 rounded-[2px] text-xs text-neutral-800">{s}</div>)}
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="text-base font-semibold text-neutral-900">Paramètres</h4>
            <div className="space-y-2">
              <label className="text-xs font-medium text-neutral-600 block">Taille des groupes : {groupSize}</label>
              <input type="range" min="2" max="10" value={groupSize} onChange={e => setGroupSize(parseInt(e.target.value))} className="w-full accent-[#0078d4]" />
            </div>
            <button onClick={generateGroups} disabled={students.length < 2} className="w-full py-2.5 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded-[2px] font-semibold transition-colors disabled:opacity-50 text-sm">
              Générer les Groupes
            </button>
          </div>
        </div>
      </div>
      {groups.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {groups.map((group, i) => (
            <div key={i} className="bg-white border border-neutral-200 p-4 rounded-[2px]">
              <h5 className="text-[#0078d4] font-semibold text-sm mb-2">Groupe {i + 1}</h5>
              <ul className="space-y-1">
                {group.map((s, j) => <li key={j} className="text-neutral-700 text-sm">{s}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const WHEEL_COLORS = ['#0078d4', '#0099bc', '#217346', '#744da9', '#d83b01', '#038387', '#8764b8', '#ca5010'];

const WheelOfFortune = () => {
  const [items, setItems] = useState<string[]>(['Option 1', 'Option 2', 'Option 3', 'Option 4']);
  const [newItem, setNewItem] = useState('');
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  const addItem = () => {
    if (isSpinning) return;
    if (newItem.trim()) {
      setItems([...items, newItem.trim()]);
      setNewItem('');
    }
  };

  const spin = () => {
    if (items.length < 2 || isSpinning) return;
    setIsSpinning(true);
    setWinner(null);

    const segmentAngle = 360 / items.length;
    const extraSpins = 5 + Math.floor(Math.random() * 4);
    const chosenIndex = Math.floor(Math.random() * items.length);
    const innerOffset = (0.15 + Math.random() * 0.7) * segmentAngle;
    const targetWheelAngle = chosenIndex * segmentAngle + innerOffset;
    const targetModRotation = (360 - targetWheelAngle) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const deltaMod = (targetModRotation - currentMod + 360) % 360;
    const newRotation = rotation + extraSpins * 360 + deltaMod;

    setRotation(newRotation);

    setTimeout(() => {
      setIsSpinning(false);
      const pointerAngleOnWheel = ((360 - (newRotation % 360)) % 360 + 360) % 360;
      const index = Math.floor(pointerAngleOnWheel / segmentAngle) % items.length;
      setWinner(items[index]);
    }, 4000);
  };

  const wheelGradient = items.length > 0
    ? `conic-gradient(from 0deg, ${items
        .map((_, i) => {
          const slice = 360 / items.length;
          let colorIdx = i % WHEEL_COLORS.length;
          if (i === items.length - 1 && items.length > 1 && colorIdx === 0) {
            colorIdx = 1;
          }
          const color = WHEEL_COLORS[colorIdx];
          return `${color} ${i * slice}deg ${(i + 1) * slice}deg`;
        })
        .join(', ')})`
    : '#0078d4';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-[#fafafa] border border-neutral-200 p-6 rounded-[2px]">
        <h4 className="text-base font-semibold text-neutral-900 mb-4">Options de la roue</h4>
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newItem}
            onChange={e => setNewItem(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addItem()}
            placeholder="Ajouter une option..."
            disabled={isSpinning}
            className="flex-1 bg-white border border-neutral-300 focus:border-[#0078d4] rounded-[2px] p-2.5 text-neutral-900 text-sm outline-none disabled:opacity-60"
          />
          <button onClick={addItem} disabled={isSpinning} className="bg-[#0078d4] hover:bg-[#106ebe] px-3 rounded-[2px] text-white disabled:opacity-50"><Plus className="w-4 h-4" /></button>
        </div>
        <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
          {items.map((item, i) => (
            <div key={i} className="bg-white border border-neutral-300 px-3 py-1.5 rounded-[2px] text-xs text-neutral-800 flex items-center gap-2">
              {item}
              <button
                onClick={() => !isSpinning && setItems(items.filter((_, idx) => idx !== i))}
                disabled={isSpinning}
                className="text-[#d13438] font-bold disabled:opacity-40"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#fafafa] border border-neutral-200 p-6 rounded-[2px] flex flex-col items-center justify-center relative overflow-hidden">
        <div className="relative w-60 h-60 md:w-72 md:h-72 mb-6">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-10">
            <div className="w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[24px] border-t-[#1f1f1f] drop-shadow" />
          </div>

          <motion.div
            animate={{ rotate: rotation }}
            transition={{ duration: 4, ease: [0.2, 0, 0.1, 1] }}
            className="w-full h-full rounded-full border-4 border-neutral-300 relative overflow-hidden shadow-lg"
            style={{ background: wheelGradient }}
          >
            {items.map((item, i) => {
              const angle = 360 / items.length;
              const rotate = angle * i;
              return (
                <React.Fragment key={i}>
                  <div
                    className="absolute top-0 left-1/2 h-1/2 w-[1px] bg-white/40 origin-bottom pointer-events-none"
                    style={{ transform: `translateX(-50%) rotate(${rotate}deg)` }}
                  />
                  <div
                    className="absolute top-0 left-1/2 h-1/2 origin-bottom flex items-start pt-4 pointer-events-none"
                    style={{ transform: `translateX(-50%) rotate(${rotate + angle / 2}deg)` }}
                  >
                    <span className="text-white font-semibold text-[10px] md:text-xs whitespace-nowrap drop-shadow" style={{ writingMode: 'vertical-rl' }}>
                      {item}
                    </span>
                  </div>
                </React.Fragment>
              );
            })}
          </motion.div>
        </div>

        <AnimatePresence mode="wait">
          {winner ? (
            <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center mb-4">
              <p className="text-neutral-500 text-xs mb-1">Résultat :</p>
              <h5 className="text-2xl font-semibold text-[#0078d4]">{winner}</h5>
            </motion.div>
          ) : (
            <p className="text-neutral-500 text-sm mb-4 h-12 flex items-center">Cliquez pour lancer la roue</p>
          )}
        </AnimatePresence>

        <button
          onClick={spin}
          disabled={items.length < 2 || isSpinning}
          className="w-full py-2.5 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded-[2px] font-semibold transition-colors disabled:opacity-50 text-sm"
        >
          {isSpinning ? 'Rotation...' : 'Lancer la roue'}
        </button>
      </div>
    </div>
  );
};

export default AdminPanel;
