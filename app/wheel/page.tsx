'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  COLOR_PALETTE,
  DEFAULT_CONFIG,
  DEFAULT_PRIZES,
  GeneratedSlice,
  PRESETS,
  PrizeItem,
  WheelConfig,
  buildWheelSlices,
} from './wheel-config';

// Lazy load react-custom-roulette Wheel to prevent SSR hydration errors
const Wheel = dynamic(
  () => import('react-custom-roulette').then((m) => m.Wheel),
  { ssr: false }
);

const CONFIG_STORAGE_KEY = 'parksafe-wheel-config-v2';
const OLD_STORAGE_KEY = 'parksafe-wheel-stock-v1';

function getStoredConfig(): WheelConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const savedConfig = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (savedConfig) {
      const parsed = JSON.parse(savedConfig) as WheelConfig;
      if (parsed.prizes && Array.isArray(parsed.prizes) && parsed.prizes.length > 0) {
        return parsed;
      }
    }

    // Check legacy migration
    const legacyRaw = localStorage.getItem(OLD_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as { phoneHolder?: number; dom?: number };
      const migratedPrizes = DEFAULT_PRIZES.map((p) => {
        if (p.id === 'kupon' && typeof legacy.dom === 'number') {
          return { ...p, stock: legacy.dom };
        }
        if (p.id === 'telefontarto' && typeof legacy.phoneHolder === 'number') {
          return { ...p, stock: legacy.phoneHolder };
        }
        return p;
      });
      return { ...DEFAULT_CONFIG, prizes: migratedPrizes };
    }
  } catch {}
  return DEFAULT_CONFIG;
}

// Web Audio sound generator (no external audio files needed)
function playSound(type: 'tick' | 'win' | 'click') {
  if (typeof window === 'undefined') return;
  try {
    const AudioContext =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } else if (type === 'tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(900 + Math.random() * 200, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.03);
    } else if (type === 'win') {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
        gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.1);
        gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + i * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.1);
        osc.stop(ctx.currentTime + i * 0.1 + 0.35);
      });
    }
  } catch {}
}

export default function WheelPage() {
  const [config, setConfig] = useState<WheelConfig>(getStoredConfig);
  const [forcedPrizeId, setForcedPrizeId] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [prizeIndex, setPrizeIndex] = useState(0);
  const [currentResult, setCurrentResult] = useState<{
    prize: PrizeItem;
    isFallback: boolean;
    optionLabel: string;
  } | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'rig' | 'prizes' | 'settings'>('rig');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [copiedNotification, setCopiedNotification] = useState(false);

  // Confetti state
  const [showConfetti, setShowConfetti] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Save config to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch (e) {
      console.error('Failed to save wheel configuration:', e);
    }
  }, [config]);

  // Generate wheel slices based on configuration
  const slices: GeneratedSlice[] = useMemo(() => {
    return buildWheelSlices(config);
  }, [config]);

  // Handle spin action
  const handleSpin = useCallback(() => {
    if (spinning || slices.length < 2) return;
    if (soundEnabled) playSound('click');

    setCurrentResult(null);
    setShowConfetti(false);

    let targetIdx: number;

    if (forcedPrizeId) {
      // Find all slice indices belonging to the forced prize
      const matchingIndices = slices
        .map((s, idx) => (s.prizeId === forcedPrizeId ? idx : -1))
        .filter((idx) => idx !== -1);

      if (matchingIndices.length > 0) {
        // Pick one of the matching slices uniformly
        const randomIndex = Math.floor(Math.random() * matchingIndices.length);
        targetIdx = matchingIndices[randomIndex];
      } else {
        // If not found (e.g. all out of stock or removed), pick random
        targetIdx = Math.floor(Math.random() * slices.length);
      }
    } else {
      // Random slice
      targetIdx = Math.floor(Math.random() * slices.length);
    }

    setPrizeIndex(targetIdx);
    setSpinning(true);
  }, [spinning, slices, forcedPrizeId, soundEnabled]);

  // Handle spin stop
  const handleStopSpinning = useCallback(() => {
    setSpinning(false);
    const winningSlice = slices[prizeIndex];
    if (!winningSlice) return;

    const prize = config.prizes.find((p) => p.id === winningSlice.prizeId) || {
      id: winningSlice.prizeId,
      label: winningSlice.option,
      sliceCount: 1,
      hasStockLimit: false,
      stock: 999,
      initialStock: 999,
      bgColor: '#34aa56',
      textColor: '#0a1f12',
      winTitle: `NYERTÉL: ${winningSlice.option}!`,
    };

    setCurrentResult({
      prize,
      isFallback: !!winningSlice.isFallback,
      optionLabel: winningSlice.option,
    });

    if (soundEnabled) {
      playSound('win');
    }
    setShowConfetti(true);

    // If one-time rig is set, reset forced prize to null
    if (config.oneTimeRig && forcedPrizeId) {
      setForcedPrizeId(null);
    }
  }, [slices, prizeIndex, config, forcedPrizeId, soundEnabled]);

  // Handle result claim / close
  const handleCloseResult = useCallback(() => {
    if (currentResult) {
      const { prize, isFallback } = currentResult;
      // Decrement stock only if it's a limited prize and not a fallback
      if (prize.hasStockLimit && !isFallback && prize.stock > 0) {
        setConfig((prev) => ({
          ...prev,
          prizes: prev.prizes.map((p) =>
            p.id === prize.id ? { ...p, stock: Math.max(0, p.stock - 1) } : p
          ),
        }));
      }
    }
    setCurrentResult(null);
    setShowConfetti(false);
  }, [currentResult]);

  // Fullscreen toggle
  function toggleFullscreen() {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  // Particle confetti effect
  useEffect(() => {
    if (!showConfetti) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#34aa56', '#ec4899', '#d6ff4a', '#EF4444', '#f59e0b', '#3b82f6', '#fff'];
    const particles = Array.from({ length: 90 }).map(() => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 200,
      y: canvas.height / 2 + (Math.random() - 0.5) * 100,
      vx: (Math.random() - 0.5) * 16,
      vy: Math.random() * -14 - 6,
      size: Math.random() * 10 + 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 10,
      gravity: 0.45,
      opacity: 1,
    }));

    let animationFrameId: number;
    function render() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.vy += p.gravity;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.opacity -= 0.007;

        if (p.opacity > 0 && p.y < canvas.height + 50) {
          alive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.opacity);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }

      if (alive) {
        animationFrameId = requestAnimationFrame(render);
      }
    }

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [showConfetti]);

  // Handlers for config edits
  function updatePrize(id: string, partial: Partial<PrizeItem>) {
    setConfig((prev) => ({
      ...prev,
      prizes: prev.prizes.map((p) => (p.id === id ? { ...p, ...partial } : p)),
    }));
  }

  function addPrize() {
    const newId = 'prize_' + Date.now();
    const nextColor = COLOR_PALETTE[config.prizes.length % COLOR_PALETTE.length];
    const newPrize: PrizeItem = {
      id: newId,
      label: 'ÚJ NYEREMÉNY',
      sliceCount: 1,
      hasStockLimit: true,
      stock: 3,
      initialStock: 3,
      bgColor: nextColor.bg,
      textColor: nextColor.text,
      winTitle: 'ÚJ NYEREMÉNYT NYERTÉL!',
      winDescription: 'Gratulálunk!',
    };
    setConfig((prev) => ({
      ...prev,
      prizes: [...prev.prizes, newPrize],
    }));
  }

  function removePrize(id: string) {
    if (config.prizes.length <= 1) return;
    if (forcedPrizeId === id) setForcedPrizeId(null);
    setConfig((prev) => ({
      ...prev,
      prizes: prev.prizes.filter((p) => p.id !== id),
    }));
  }

  function applyPreset(presetIndex: number) {
    const preset = PRESETS[presetIndex];
    if (!preset) return;
    setConfig((prev) => ({
      ...prev,
      prizes: JSON.parse(JSON.stringify(preset.prizes)),
    }));
    setForcedPrizeId(null);
  }

  function resetAllStock() {
    setConfig((prev) => ({
      ...prev,
      prizes: prev.prizes.map((p) => ({
        ...p,
        stock: p.initialStock,
      })),
    }));
  }

  function exportConfigJson() {
    const json = JSON.stringify(config, null, 2);
    navigator.clipboard.writeText(json).then(() => {
      setCopiedNotification(true);
      setTimeout(() => setCopiedNotification(false), 2500);
    });
  }

  // Active rigged prize info
  const activeRiggedPrize = config.prizes.find((p) => p.id === forcedPrizeId);
  const totalWheelSlices = slices.length;

  return (
    <main
      className="grid-bg"
      style={{
        minHeight: '100vh',
        padding: '32px 20px 80px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        overflowX: 'hidden',
      }}
    >
      {/* Top Section / Header */}
      <div style={{ textAlign: 'center', maxWidth: 800, margin: '0 auto', zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <span className="sec-num" style={{ marginBottom: 4 }}>§ WHEEL / PARKSAFE EVENT</span>
          {forcedPrizeId && activeRiggedPrize && (
            <span
              className="mono"
              style={{
                background: 'var(--ink)',
                color: 'var(--acid)',
                padding: '4px 8px',
                fontSize: 11,
                fontWeight: 700,
                borderRadius: 3,
                border: '1.5px solid var(--acid)',
                letterSpacing: '0.05em',
                marginBottom: 4,
              }}
            >
              🎯 RIG: {activeRiggedPrize.label}
            </span>
          )}
        </div>

        <h1
          className="hx"
          style={{
            fontSize: 'clamp(28px, 4.5vw, 54px)',
            textAlign: 'center',
            margin: '6px 0 12px',
            letterSpacing: '-0.03em',
            textTransform: 'uppercase',
            lineHeight: 1.05,
          }}
        >
          REGISTER AND <span style={{ color: 'var(--green)' }}>WIN</span>!
        </h1>
      </div>

      {/* Wheel Area */}
      <div
        className="wheel-scale-wrap"
        style={{
          width: '100%',
          display: 'grid',
          placeItems: 'center',
          position: 'relative',
          zIndex: 10,
        }}
      >
        <div
          className="wheel-scale"
          style={{
            position: 'relative',
            lineHeight: 0,
          }}
        >
          {slices.length >= 2 ? (
            <Wheel
              key={slices.map((d) => d.option + d.style.backgroundColor).join('|')}
              mustStartSpinning={spinning}
              prizeNumber={prizeIndex}
              data={slices.map((s) => ({
                option: s.option,
                style: s.style,
              }))}
              onStopSpinning={handleStopSpinning}
              outerBorderColor="#0a1f12"
              outerBorderWidth={8}
              innerBorderColor="#0a1f12"
              innerBorderWidth={3}
              radiusLineColor="#0a1f12"
              radiusLineWidth={2.5}
              fontFamily="helvetica"
              fontWeight="bold"
              fontSize={slices.length > 10 ? 11 : slices.length > 7 ? 13 : 15}
              textDistance={slices.length > 10 ? 62 : 68}
              spinDuration={0.65}
            />
          ) : (
            <div
              className="card-lg"
              style={{
                padding: 30,
                textAlign: 'center',
                maxWidth: 360,
                background: 'var(--cream)',
              }}
            >
              <p style={{ fontWeight: 700, marginBottom: 12 }}>Legalább 2 szelet szükséges a kerékhez!</p>
              <button className="btn" onClick={() => applyPreset(0)}>
                Alapértelmezett visszaállítása
              </button>
            </div>
          )}

          {/* Center Spin Button */}
          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning || slices.length < 2}
            aria-label="Pörgetés indítása"
            className="spin-center-btn"
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 92,
              height: 92,
              borderRadius: '50%',
              border: '3.5px solid var(--ink)',
              background: spinning ? 'var(--paper-2)' : 'var(--green)',
              color: spinning ? 'var(--ink-soft)' : '#fff',
              fontFamily: 'var(--font-archivo-black), "Archivo Black", sans-serif',
              fontSize: 14,
              letterSpacing: '-0.02em',
              cursor: spinning || slices.length < 2 ? 'not-allowed' : 'pointer',
              boxShadow: spinning ? '2px 2px 0 0 var(--ink)' : '4px 4px 0 0 var(--ink)',
              transition: 'transform 0.12s ease, box-shadow 0.12s ease, background-color 0.2s',
              zIndex: 15,
              lineHeight: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <span>{spinning ? 'PÖRÖG...' : 'SPIN!'}</span>
            {!spinning && (
              <span
                className="mono"
                style={{
                  fontSize: 7.5,
                  letterSpacing: '0.08em',
                  opacity: 0.9,
                }}
              >
                PÖRGESS
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Wheel CSS responsive scaling */}
      <style>{`
        .wheel-scale { transform: scale(1.55); transform-origin: center; margin: 95px 0 115px; }
        @media (max-width: 1200px) { .wheel-scale { transform: scale(1.38); margin: 75px 0 90px; } }
        @media (max-width: 900px) { .wheel-scale { transform: scale(1.18); margin: 50px 0 65px; } }
        @media (max-width: 640px) { .wheel-scale { transform: scale(0.95); margin: 20px 0 35px; } }

        .spin-center-btn:hover:not(:disabled) {
          transform: translate(-50%, -50%) scale(1.04);
          background-color: var(--green-dark) !important;
          box-shadow: 5px 5px 0 0 var(--ink) !important;
        }
        .spin-center-btn:active:not(:disabled) {
          transform: translate(-50%, -50%) scale(0.97);
          box-shadow: 2px 2px 0 0 var(--ink) !important;
        }

        /* Custom scrollbar for admin panel */
        .admin-scroll::-webkit-scrollbar { width: 6px; }
        .admin-scroll::-webkit-scrollbar-track { background: var(--paper-2); }
        .admin-scroll::-webkit-scrollbar-thumb { background: var(--ink); border-radius: 3px; }
      `}</style>

      {/* Confetti Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 99,
          display: showConfetti ? 'block' : 'none',
        }}
      />

      {/* Win Result Modal */}
      {currentResult && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(10,31,18,0.7)',
            backdropFilter: 'blur(3px)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
            zIndex: 100,
            animation: 'fadeIn 0.2s ease-out',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseResult();
          }}
        >
          <div
            className="card-lg"
            style={{
              width: '100%',
              maxWidth: 440,
              padding: '36px 28px',
              background: 'var(--cream)',
              textAlign: 'center',
              position: 'relative',
              animation: 'slideUp 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: currentResult.prize.bgColor,
                color: currentResult.prize.textColor,
                border: '3px solid var(--ink)',
                boxShadow: '3px 3px 0 0 var(--ink)',
                display: 'grid',
                placeItems: 'center',
                fontSize: 28,
                margin: '0 auto 16px',
              }}
            >
              🎉
            </div>

            <span className="sec-num" style={{ marginBottom: 12 }}>
              § GRATULÁLUNK
            </span>

            <h2
              className="hx"
              style={{
                fontSize: 28,
                margin: '8px 0 12px',
                color: 'var(--ink)',
                lineHeight: 1.1,
              }}
            >
              {currentResult.isFallback
                ? config.fallbackLabel
                : currentResult.prize.winTitle || currentResult.prize.label}
            </h2>

            {currentResult.prize.winDescription && (
              <p
                style={{
                  fontSize: 14,
                  color: 'var(--ink-soft)',
                  marginBottom: 24,
                  fontWeight: 500,
                }}
              >
                {currentResult.prize.winDescription}
              </p>
            )}

            {currentResult.prize.hasStockLimit && (
              <div
                className="mono"
                style={{
                  fontSize: 12,
                  marginBottom: 20,
                  color: 'var(--ink-soft)',
                  background: 'var(--paper-2)',
                  padding: '6px 12px',
                  borderRadius: 4,
                  display: 'inline-block',
                  border: '1.5px solid var(--ink)',
                }}
              >
                Hátralévő készlet: {Math.max(0, currentResult.prize.stock - 1)} db
              </div>
            )}

            <div style={{ marginTop: 8 }}>
              <button
                className="btn big"
                onClick={handleCloseResult}
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  fontSize: 17,
                }}
              >
                OK / ÁTVÉTEL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Left Floating Fullscreen & Sound Controls */}
      <div
        style={{
          position: 'fixed',
          top: 20,
          left: 20,
          display: 'flex',
          gap: 10,
          zIndex: 80,
        }}
      >
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="Teljes képernyő"
          title="Teljes képernyő váltása"
          style={{
            width: 44,
            height: 44,
            border: '2.5px solid var(--ink)',
            background: 'var(--paper-2)',
            boxShadow: '2px 2px 0 0 var(--ink)',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
            borderRadius: 4,
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none">
            <path
              d="M4 9 V4 H9 M20 9 V4 H15 M4 15 V20 H9 M20 15 V20 H15"
              stroke="var(--ink)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-label="Hang némítása/bekapcsolása"
          title={soundEnabled ? 'Hang kikapcsolása' : 'Hang bekapcsolása'}
          style={{
            width: 44,
            height: 44,
            border: '2.5px solid var(--ink)',
            background: soundEnabled ? 'var(--paper-2)' : 'var(--cream)',
            boxShadow: '2px 2px 0 0 var(--ink)',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
            borderRadius: 4,
          }}
        >
          {soundEnabled ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          )}
        </button>
      </div>

      {/* Bottom Right Floating Admin Button */}
      <div
        style={{
          position: 'fixed',
          bottom: 20,
          right: 20,
          zIndex: 90,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 12,
        }}
      >
        {/* Admin Drawer / Modal */}
        {adminOpen && (
          <div
            className="card-lg admin-scroll"
            style={{
              width: 'min(480px, calc(100vw - 32px))',
              maxHeight: 'min(82vh, 680px)',
              overflowY: 'auto',
              padding: '20px 20px 24px',
              background: 'var(--cream)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '6px 6px 0 0 var(--ink)',
            }}
          >
            {/* Header with Tabs */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="mono" style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.08em' }}>
                  ⚙️ KERÉK VEZÉRLŐPULT
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAdminOpen(false)}
                style={{
                  padding: '4px 8px',
                  fontWeight: 800,
                  fontSize: 16,
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            {/* Navigation Tabs */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: 6,
                background: 'var(--paper-2)',
                padding: 4,
                borderRadius: 4,
                border: '2px solid var(--ink)',
              }}
            >
              <TabBtn
                active={activeTab === 'rig'}
                onClick={() => setActiveTab('rig')}
              >
                🎯 RIGGELÉS
              </TabBtn>
              <TabBtn
                active={activeTab === 'prizes'}
                onClick={() => setActiveTab('prizes')}
              >
                ⚙️ SZELETEK ({totalWheelSlices})
              </TabBtn>
              <TabBtn
                active={activeTab === 'settings'}
                onClick={() => setActiveTab('settings')}
              >
                📦 PRESETEK
              </TabBtn>
            </div>

            {/* TAB 1: RIGGING / FORCED NEXT PRIZE */}
            {activeTab === 'rig' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Status Box */}
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 4,
                    border: '2px solid var(--ink)',
                    background: forcedPrizeId ? 'var(--green-100)' : 'var(--paper-2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-soft)' }}>
                      KÖVETKEZŐ PÖRGETÉS ÁLLAPOTA:
                    </span>
                    {forcedPrizeId && (
                      <button
                        type="button"
                        onClick={() => setForcedPrizeId(null)}
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          textDecoration: 'underline',
                          cursor: 'pointer',
                        }}
                      >
                        Rig törlése
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18 }}>{forcedPrizeId ? '🎯' : '🎲'}</span>
                    <span className="hx" style={{ fontSize: 16 }}>
                      {forcedPrizeId && activeRiggedPrize
                        ? `${activeRiggedPrize.label} (${activeRiggedPrize.sliceCount} szelet a keréken)`
                        : 'Véletlenszerű (Nincs csalás)'}
                    </span>
                  </div>
                </div>

                {/* Prize quick selector buttons */}
                <div>
                  <div className="mono" style={{ fontSize: 11, fontWeight: 700, marginBottom: 8, color: 'var(--ink-soft)' }}>
                    KATTINTS A NYEREMÉNYRE A KÖVETKEZŐ PÖRGETÉS FORSZÍROZÁSÁHOZ:
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setForcedPrizeId(null)}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 4,
                        border: '2px solid var(--ink)',
                        background: !forcedPrizeId ? 'var(--ink)' : '#fff',
                        color: !forcedPrizeId ? '#fff' : 'var(--ink)',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: !forcedPrizeId ? 'none' : '2px 2px 0 0 var(--ink)',
                      }}
                    >
                      <span>🎲 Véletlenszerű pörgetés (Random)</span>
                      {!forcedPrizeId && <span>✓ AKTÍV</span>}
                    </button>

                    {config.prizes.map((prize) => {
                      const isRigged = forcedPrizeId === prize.id;
                      const isOutOfStock = prize.hasStockLimit && prize.stock <= 0;
                      return (
                        <button
                          key={prize.id}
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => setForcedPrizeId(isRigged ? null : prize.id)}
                          style={{
                            padding: '10px 14px',
                            borderRadius: 4,
                            border: isRigged ? '3px solid var(--ink)' : '2px solid var(--ink)',
                            background: isRigged ? prize.bgColor : isOutOfStock ? 'var(--paper-2)' : '#fff',
                            color: isRigged ? prize.textColor : isOutOfStock ? 'var(--ink-soft)' : 'var(--ink)',
                            fontWeight: 700,
                            fontSize: 13,
                            cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            opacity: isOutOfStock ? 0.6 : 1,
                            boxShadow: isRigged ? '3px 3px 0 0 var(--ink)' : '2px 2px 0 0 var(--ink)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              style={{
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                background: prize.bgColor,
                                border: '1.5px solid var(--ink)',
                                display: 'inline-block',
                              }}
                            />
                            <span>{prize.label}</span>
                            <span
                              className="mono"
                              style={{
                                fontSize: 10,
                                padding: '2px 6px',
                                background: 'rgba(0,0,0,0.08)',
                                borderRadius: 3,
                              }}
                            >
                              {prize.sliceCount} szelet
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {prize.hasStockLimit && (
                              <span className="mono" style={{ fontSize: 11 }}>
                                {isOutOfStock ? 'ELFOGYOTT' : `${prize.stock} db`}
                              </span>
                            )}
                            {isRigged && <span style={{ fontWeight: 900 }}>🎯 RIGGELVE</span>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* One time rig toggle */}
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 4,
                    background: 'var(--paper)',
                    border: '1.5px solid var(--ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>Egyszeri rig mód</div>
                    <div style={{ fontSize: 10, color: 'var(--ink-soft)' }}>
                      Pörgetés után automatikusan visszaáll véletlenszerűre
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.oneTimeRig}
                    onChange={(e) => setConfig((prev) => ({ ...prev, oneTimeRig: e.target.checked }))}
                    style={{ width: 18, height: 18, cursor: 'pointer', accentColor: 'var(--green)' }}
                  />
                </div>
              </div>
            )}

            {/* TAB 2: PRIZES & WHEEL SLICES CONFIGURATION */}
            {activeTab === 'prizes' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Layout Mode & Total Slices Info */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: 'var(--paper-2)',
                    borderRadius: 4,
                    border: '1.5px solid var(--ink)',
                  }}
                >
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                    ÖSSZESEN: {totalWheelSlices} SZELET
                  </span>

                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      title="Egyenletesen elosztott szeletek"
                      onClick={() => setConfig((prev) => ({ ...prev, layoutMode: 'interleaved' }))}
                      style={{
                        padding: '4px 8px',
                        fontSize: 11,
                        fontWeight: 700,
                        border: '1.5px solid var(--ink)',
                        background: config.layoutMode === 'interleaved' ? 'var(--ink)' : '#fff',
                        color: config.layoutMode === 'interleaved' ? '#fff' : 'var(--ink)',
                        cursor: 'pointer',
                        borderRadius: 3,
                      }}
                    >
                      🔀 Elosztva
                    </button>
                    <button
                      type="button"
                      title="Csoportosított sorrend"
                      onClick={() => setConfig((prev) => ({ ...prev, layoutMode: 'grouped' }))}
                      style={{
                        padding: '4px 8px',
                        fontSize: 11,
                        fontWeight: 700,
                        border: '1.5px solid var(--ink)',
                        background: config.layoutMode === 'grouped' ? 'var(--ink)' : '#fff',
                        color: config.layoutMode === 'grouped' ? '#fff' : 'var(--ink)',
                        cursor: 'pointer',
                        borderRadius: 3,
                      }}
                    >
                      📋 Csoportos
                    </button>
                    <button
                      type="button"
                      title="Véletlen keverés"
                      onClick={() => setConfig((prev) => ({ ...prev, layoutMode: 'shuffled' }))}
                      style={{
                        padding: '4px 8px',
                        fontSize: 11,
                        fontWeight: 700,
                        border: '1.5px solid var(--ink)',
                        background: config.layoutMode === 'shuffled' ? 'var(--ink)' : '#fff',
                        color: config.layoutMode === 'shuffled' ? '#fff' : 'var(--ink)',
                        cursor: 'pointer',
                        borderRadius: 3,
                      }}
                    >
                      🎲 Keverve
                    </button>
                  </div>
                </div>

                {/* Prizes List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {config.prizes.map((prize) => (
                    <div
                      key={prize.id}
                      style={{
                        padding: 12,
                        borderRadius: 4,
                        border: '2px solid var(--ink)',
                        background: '#fff',
                        boxShadow: '2px 2px 0 0 var(--ink)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      {/* Row 1: Name, Color Swatch & Delete */}
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <div
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            background: prize.bgColor,
                            border: '2px solid var(--ink)',
                            flexShrink: 0,
                          }}
                        />

                        <input
                          type="text"
                          value={prize.label}
                          onChange={(e) => updatePrize(prize.id, { label: e.target.value })}
                          placeholder="Nyeremény neve (pl. 50% Kupon)"
                          style={{
                            flex: 1,
                            padding: '6px 8px',
                            border: '1.5px solid var(--ink)',
                            fontWeight: 700,
                            fontFamily: 'inherit',
                            fontSize: 13,
                            background: 'var(--paper)',
                            borderRadius: 3,
                          }}
                        />

                        {config.prizes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePrize(prize.id)}
                            aria-label="Nyeremény törlése"
                            style={{
                              padding: '4px 8px',
                              border: '1.5px solid var(--ink)',
                              background: 'var(--paper-2)',
                              cursor: 'pointer',
                              fontWeight: 800,
                              fontSize: 12,
                              borderRadius: 3,
                            }}
                          >
                            🗑️
                          </button>
                        )}
                      </div>

                      {/* Row 2: Slice Count on Wheel & Stock Management */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        {/* Slice count */}
                        <div style={{ background: 'var(--paper)', padding: 8, borderRadius: 3, border: '1px solid var(--ink)' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4 }}>
                            Szelet a keréken:
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => updatePrize(prize.id, { sliceCount: Math.max(0, prize.sliceCount - 1) })}
                              style={{ width: 26, height: 26, border: '1.5px solid var(--ink)', fontWeight: 800, background: '#fff', cursor: 'pointer' }}
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min="0"
                              max="30"
                              value={prize.sliceCount}
                              onChange={(e) => updatePrize(prize.id, { sliceCount: Math.max(0, parseInt(e.target.value) || 0) })}
                              style={{ width: 44, textAlign: 'center', fontWeight: 800, border: '1px solid var(--ink)', height: 26 }}
                            />
                            <button
                              type="button"
                              onClick={() => updatePrize(prize.id, { sliceCount: prize.sliceCount + 1 })}
                              style={{ width: 26, height: 26, border: '1.5px solid var(--ink)', fontWeight: 800, background: '#fff', cursor: 'pointer' }}
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Stock count */}
                        <div style={{ background: 'var(--paper)', padding: 8, borderRadius: 3, border: '1px solid var(--ink)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <span style={{ fontSize: 11, fontWeight: 700 }}>Készlet (Stock):</span>
                            <button
                              type="button"
                              onClick={() => updatePrize(prize.id, { hasStockLimit: !prize.hasStockLimit })}
                              style={{ fontSize: 9, fontWeight: 700, textDecoration: 'underline', cursor: 'pointer' }}
                            >
                              {prize.hasStockLimit ? 'Végtelen?' : 'Korlátozott?'}
                            </button>
                          </div>

                          {prize.hasStockLimit ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <button
                                type="button"
                                onClick={() => updatePrize(prize.id, { stock: Math.max(0, prize.stock - 1) })}
                                style={{ width: 26, height: 26, border: '1.5px solid var(--ink)', fontWeight: 800, background: '#fff', cursor: 'pointer' }}
                              >
                                −
                              </button>
                              <span className="mono" style={{ fontSize: 13, fontWeight: 800, flex: 1, textAlign: 'center' }}>
                                {prize.stock} / {prize.initialStock}
                              </span>
                              <button
                                type="button"
                                onClick={() => updatePrize(prize.id, { stock: prize.stock + 1, initialStock: Math.max(prize.initialStock, prize.stock + 1) })}
                                style={{ width: 26, height: 26, border: '1.5px solid var(--ink)', fontWeight: 800, background: '#fff', cursor: 'pointer' }}
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <div className="mono" style={{ fontSize: 11, color: 'var(--green-deep)', fontWeight: 700, height: 26, display: 'flex', alignItems: 'center' }}>
                              ∞ Végtelen készlet
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Row 3: Color presets picker */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--ink-soft)' }}>Szín:</span>
                        {COLOR_PALETTE.map((c, cIdx) => (
                          <button
                            key={cIdx}
                            type="button"
                            title={c.name}
                            onClick={() => updatePrize(prize.id, { bgColor: c.bg, textColor: c.text })}
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: '50%',
                              background: c.bg,
                              border: prize.bgColor === c.bg ? '2.5px solid var(--ink)' : '1px solid rgba(0,0,0,0.3)',
                              transform: prize.bgColor === c.bg ? 'scale(1.25)' : 'none',
                              cursor: 'pointer',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add new prize button */}
                <button
                  type="button"
                  onClick={addPrize}
                  style={{
                    padding: '12px 16px',
                    border: '2.5px dashed var(--ink)',
                    background: 'var(--paper)',
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: 'pointer',
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <span>+ ÚJ NYEREMÉNY HOZZÁADÁSA</span>
                </button>
              </div>
            )}

            {/* TAB 3: PRESETS & SYSTEM SETTINGS */}
            {activeTab === 'settings' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Preset Templates */}
                <div>
                  <div className="mono" style={{ fontSize: 11, fontWeight: 700, marginBottom: 8, color: 'var(--ink-soft)' }}>
                    GYORS PRESETEK / MINTÁK BETÖLTÉSE:
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => applyPreset(idx)}
                        style={{
                          padding: '10px 12px',
                          border: '2px solid var(--ink)',
                          background: '#fff',
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderRadius: 4,
                          boxShadow: '2px 2px 0 0 var(--ink)',
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 2 }}>
                          {preset.name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--ink-soft)' }}>
                          {preset.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions & Utilities */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={resetAllStock}
                    style={{
                      padding: '10px 14px',
                      border: '2px solid var(--ink)',
                      background: 'var(--paper-2)',
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: 'pointer',
                      borderRadius: 4,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    🔄 Készletek újratöltése (Reset Stock)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Biztosan visszaállítod az alapértelmezett beállításokat?')) {
                        setConfig(DEFAULT_CONFIG);
                        setForcedPrizeId(null);
                      }
                    }}
                    style={{
                      padding: '10px 14px',
                      border: '2px solid var(--ink)',
                      background: '#fff',
                      color: 'var(--danger)',
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: 'pointer',
                      borderRadius: 4,
                    }}
                  >
                    ⚠️ Gyári beállítások visszaállítása
                  </button>

                  <button
                    type="button"
                    onClick={exportConfigJson}
                    style={{
                      padding: '8px 12px',
                      border: '1.5px solid var(--ink)',
                      background: 'var(--paper)',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                      borderRadius: 4,
                    }}
                  >
                    {copiedNotification ? '✓ Konfiguráció vágólapra másolva!' : '📋 Konfiguráció másolása (JSON)'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Toggle Admin Button */}
        <button
          type="button"
          aria-label={adminOpen ? 'Vezérlőpult bezárása' : 'Vezérlőpult megnyitása'}
          title="Kerék beállítások & Riggelés"
          onClick={() => setAdminOpen((v) => !v)}
          style={{
            width: 52,
            height: 52,
            border: '3px solid var(--ink)',
            background: adminOpen ? 'var(--cream)' : forcedPrizeId ? 'var(--acid)' : 'var(--paper-2)',
            boxShadow: '3px 3px 0 0 var(--ink)',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
            borderRadius: 6,
            position: 'relative',
          }}
        >
          {forcedPrizeId && (
            <span
              style={{
                position: 'absolute',
                top: -6,
                right: -6,
                width: 16,
                height: 16,
                borderRadius: '50%',
                background: 'var(--danger)',
                border: '1.5px solid var(--ink)',
                display: 'block',
              }}
            />
          )}

          {adminOpen ? (
            <svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M3 3 L15 15 M15 3 L3 15" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none">
              <circle cx="12" cy="12" r="3" stroke="var(--ink)" strokeWidth="2.2" />
              <path
                d="M12 2 L12 5 M12 19 L12 22 M2 12 L5 12 M19 12 L22 12 M4.9 4.9 L7 7 M17 17 L19.1 19.1 M4.9 19.1 L7 17 M17 7 L19.1 4.9"
                stroke="var(--ink)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          )}
        </button>
      </div>
    </main>
  );
}

function TabBtn({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: '7px 8px',
        background: active ? 'var(--ink)' : 'transparent',
        color: active ? '#fff' : 'var(--ink)',
        fontFamily: 'var(--font-jetbrains-mono), monospace',
        fontSize: 11,
        fontWeight: 700,
        borderRadius: 3,
        border: 'none',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        letterSpacing: '0.02em',
      }}
    >
      {children}
    </button>
  );
}
