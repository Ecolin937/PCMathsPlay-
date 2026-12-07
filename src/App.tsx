import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminPanel } from './components/AdminPanel';

const splashParticles = Array.from({ length: 16 }).map((_, i) => {
  const angle = (i * 360) / 16;
  const rad = (angle * Math.PI) / 180;
  const distance = 140 + (i % 3) * 35;
  const tx = Math.cos(rad) * distance;
  const ty = Math.sin(rad) * distance;
  const size = 3 + (i % 2) * 3;
  return { tx, ty, size };
});

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [splashPhase, setSplashPhase] = useState<'studio' | 'impact'>('studio');

  useEffect(() => {
    const phaseTimer = setTimeout(() => {
      setSplashPhase('impact');
    }, 2000);

    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, 5000);

    return () => {
      clearTimeout(phaseTimer);
      clearTimeout(splashTimer);
    };
  }, []);

  return (
    <div className="min-h-screen-dynamic win10-wallpaper overflow-hidden selection:bg-[#0078d4]/30 relative">
      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="splash"
            initial={{ opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[9999] bg-[#001830] flex flex-col items-center justify-center overflow-hidden select-none"
          >
            <AnimatePresence mode="wait">
              {splashPhase === 'studio' ? (
                <motion.div
                  key="phase1"
                  id="phase1"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.85, filter: "blur(8px)" }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="relative flex flex-col items-center justify-center h-full w-full bg-[#001428] overflow-hidden"
                >
                  <div
                    className="relative flex items-center justify-center gap-1 md:gap-4 h-full w-full"
                    style={{ perspective: '1200px' }}
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{
                        opacity: [0, 0, 0.9, 0.75, 0],
                        scale: [0.5, 0.5, 1.5, 1.8, 2.2]
                      }}
                      transition={{
                        duration: 2.0,
                        times: [0, 0.15, 0.5, 0.85, 1.0],
                        ease: "easeOut"
                      }}
                      className="absolute w-[600px] h-[600px] bg-gradient-to-tr from-[#0078d4]/45 via-[#00bcf2]/35 to-[#38bdf8]/40 rounded-full blur-[120px] pointer-events-none mix-blend-screen m-auto z-0"
                    />

                    <motion.div
                      initial={{ x: -280, opacity: 0, rotateY: -75, scale: 0.7 }}
                      animate={{
                        x: [-280, 0, 0, -120],
                        rotateY: [-75, 0, 0, -90],
                        scale: [0.7, 1, 1, 0.3],
                        opacity: [0, 1, 1, 0],
                      }}
                      transition={{
                        duration: 2.0,
                        times: [0, 0.15, 0.85, 1.0],
                        ease: "easeInOut"
                      }}
                      className="relative text-8xl md:text-[12rem] font-black italic tracking-tighter select-none font-sans z-10 flex items-center justify-center"
                    >
                      <span
                        className="text-[#002850]"
                        style={{
                          textShadow: "0 1px 0 #001a35, 0 2px 0 #001a35, 0 3px 0 #001a35, 0 4px 0 #001022"
                        }}
                      >
                        M
                      </span>
                      <motion.span
                        className="absolute inset-0 text-white flex items-center justify-center"
                        animate={{
                          clipPath: [
                            "inset(100% -20% -20% -20%)",
                            "inset(100% -20% -20% -20%)",
                            "inset(-20% -20% -20% -20%)",
                            "inset(-20% -20% -20% -20%)"
                          ]
                        }}
                        transition={{
                          duration: 2.0,
                          times: [0, 0.15, 0.85, 1.0],
                          ease: "easeInOut"
                        }}
                        style={{
                          textShadow: "0 1px 0 #fff, 0 2px 0 #e0f2fe, 0 3px 0 #bae6fd, 0 0 40px rgba(0,188,242,0.8)"
                        }}
                      >
                        M
                      </motion.span>
                    </motion.div>

                    <motion.div
                      initial={{ x: 280, opacity: 0, rotateY: 75, scale: 0.7 }}
                      animate={{
                        x: [280, 0, 0, 120],
                        rotateY: [75, 0, 0, 90],
                        scale: [0.7, 1, 1, 0.3],
                        opacity: [0, 1, 1, 0],
                      }}
                      transition={{
                        duration: 2.0,
                        times: [0, 0.15, 0.85, 1.0],
                        ease: "easeInOut"
                      }}
                      className="relative text-8xl md:text-[12rem] font-black italic tracking-tighter select-none font-sans z-10 flex items-center justify-center"
                    >
                      <span
                        className="text-[#002850]"
                        style={{
                          textShadow: "0 1px 0 #001a35, 0 2px 0 #001a35, 0 3px 0 #001a35, 0 4px 0 #001022"
                        }}
                      >
                        P
                      </span>
                      <motion.span
                        className="absolute inset-0 text-white flex items-center justify-center"
                        animate={{
                          clipPath: [
                            "inset(100% -20% -20% -20%)",
                            "inset(100% -20% -20% -20%)",
                            "inset(-20% -20% -20% -20%)",
                            "inset(-20% -20% -20% -20%)"
                          ]
                        }}
                        transition={{
                          duration: 2.0,
                          times: [0, 0.15, 0.85, 1.0],
                          ease: "easeInOut"
                        }}
                        style={{
                          textShadow: "0 1px 0 #fff, 0 2px 0 #e0f2fe, 0 3px 0 #bae6fd, 0 0 40px rgba(0,188,242,0.8)"
                        }}
                      >
                        P
                      </motion.span>
                    </motion.div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="phase2"
                  id="phase2"
                  className="absolute inset-0 flex flex-col items-center justify-center win10-wallpaper"
                >
                  <div className="absolute inset-0 win10-rays pointer-events-none" />

                  <motion.div
                    animate={{
                      x: [0, 0, -12, 12, -8, 8, -4, 4, 0],
                      y: [0, 0, 8, -8, 5, -5, 2, -2, 0]
                    }}
                    transition={{
                      duration: 0.45,
                      times: [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.8, 0.9, 1],
                      ease: "easeInOut"
                    }}
                    className="relative flex flex-col items-center justify-center"
                  >
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{
                        scale: [0, 2.4, 1],
                        opacity: [0, 0.9, 0.2]
                      }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="absolute w-80 h-80 rounded-full bg-gradient-to-r from-[#0078d4]/40 to-[#00bcf2]/40 blur-2xl pointer-events-none"
                    />

                    {splashParticles.map((p, i) => (
                      <motion.div
                        key={i}
                        initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                        animate={{
                          x: p.tx,
                          y: p.ty,
                          scale: [0, 1.6, 0],
                          opacity: [0, 1, 0.8, 0]
                        }}
                        transition={{
                          duration: 0.85,
                          ease: [0.1, 0.8, 0.2, 1]
                        }}
                        className={`absolute rounded-none pointer-events-none ${
                          i % 3 === 0
                            ? 'bg-[#00bcf2] shadow-[0_0_12px_#00bcf2]'
                            : i % 3 === 1
                              ? 'bg-[#0078d4] shadow-[0_0_12px_#0078d4]'
                              : 'bg-white shadow-[0_0_12px_#ffffff]'
                        }`}
                        style={{
                          width: `${p.size}px`,
                          height: `${p.size}px`,
                        }}
                      />
                    ))}

                    {/* Windows 10 4-pane emblem */}
                    <motion.div
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      className="grid grid-cols-2 gap-1.5 mb-5"
                    >
                      <div className="w-6 h-6 bg-[#00bcf2] shadow-[0_0_15px_rgba(0,188,242,0.5)]" />
                      <div className="w-6 h-6 bg-[#0078d4] shadow-[0_0_15px_rgba(0,120,212,0.5)]" />
                      <div className="w-6 h-6 bg-[#0078d4] shadow-[0_0_15px_rgba(0,120,212,0.5)]" />
                      <div className="w-6 h-6 bg-[#38bdf8] shadow-[0_0_15px_rgba(56,189,248,0.5)]" />
                    </motion.div>

                    <motion.div
                      initial={{ scale: 0.25, y: -80, opacity: 0 }}
                      animate={{
                        scale: [0.25, 1.08, 1],
                        y: [-80, 10, 0],
                        opacity: 1
                      }}
                      transition={{ duration: 0.7, ease: "easeOut" }}
                      className="relative overflow-hidden px-10 py-3 flex items-center justify-center"
                    >
                      <h1 className="text-5xl md:text-8xl font-bold tracking-tight select-none flex">
                        <span className="text-white">Maths</span>
                        <span className="text-[#38bdf8] ml-1">Play</span>
                      </h1>

                      <motion.div
                        initial={{ x: "-100%", opacity: 0 }}
                        animate={{ x: "200%", opacity: [0, 1, 1, 0] }}
                        transition={{ duration: 1.2, delay: 0.3, ease: "easeInOut" }}
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent -skew-x-12 pointer-events-none"
                      />
                    </motion.div>

                    <motion.p
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.45 }}
                      className="text-xs md:text-sm font-medium text-sky-100/90 mt-2 text-center tracking-[0.25em] uppercase"
                    >
                      Windows 10 Edition · Panneau Administratif
                    </motion.p>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <AdminPanel />
    </div>
  );
}
