import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useGameEngine } from '../../Logic/useGameEngine';
import InterstitialAd from '../../components/InterstitialAd';
import {
  KeyboardLayoutMode,
  MonochromeVariant,
  RiderCharacter,
  ViewMode,
  VisualColorMode,
  VisualDimensionMode,
  VisualPreferences
} from '../../Logic/types';
import { SFXManager } from '../../Sound/SFX/SFXManager';
import { BGMManager, BgmTrackMode } from '../../Sound/BGM/BGMManager';
import { speak } from '../../Sound/TTS/TTSService';
import { DOM_ELEMENT_IDS, restoreGameFocus } from '../../Dom';
import {
  AIDomCoordinator,
  BGM_TRACK_OPTIONS,
  COLOR_OPTIONS,
  DEFAULT_VISUAL_PREFERENCES,
  DIMENSION_OPTIONS,
  MONOCHROME_OPTIONS,
  MenuBarOpenId,
  applyColorSelection,
  applyDimensionSelection,
  applyMonochromeVariantSelection,
  buildPlayAreaHudModel,
  buildVisualsSummaryLabel,
  clampMasterVolumePercent,
  getDefaultPlayAreaSettings,
  resolveCameraPerspectiveCapability,
  resolvePlayAreaControlHints,
  shouldTriggerInterstitialAd,
  toggleDotMatrixSelection
} from '../../AI/In-Game';

interface PlayAreaViewProps {
  onBack: () => void;
  selectedGoat: string;
  selectedRider: RiderCharacter | null;
}

export default function PlayAreaView({ onBack, selectedGoat, selectedRider }: PlayAreaViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuBarRef = useRef<HTMLElement>(null);

  const initialDefaults = useMemo(() => getDefaultPlayAreaSettings(), []);

  const [showAd, setShowAd] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuBarOpenId>(null);

  // Clean Menu states
  const [announcePoints, setAnnouncePoints] = useState(initialDefaults.announcePoints);
  const [soundLevel, setSoundLevel] = useState<number>(initialDefaults.defaultMasterVolumePercent);
  const [bgmTrackMode, setBgmTrackMode] = useState<BgmTrackMode>(() => BGMManager.getTrackMode());
  const [keyboardLayout, setKeyboardLayout] = useState<KeyboardLayoutMode>(initialDefaults.keyboardLayout);
  const [viewMode, setViewMode] = useState<ViewMode>(initialDefaults.viewMode);

  const [visualPrefs, setVisualPrefs] = useState<VisualPreferences>(DEFAULT_VISUAL_PREFERENCES);

  const [rotateView, setRotateView] = useState(false);
  const [viewportPlan, setViewportPlan] = useState(() => AIDomCoordinator.computePlayViewportPlan(false));

  const cameraCap = resolveCameraPerspectiveCapability(selectedRider, viewMode);
  const canUseRiderView = cameraCap.canUseRiderView;

  const handleToggleViewMode = () => {
    if (!canUseRiderView) {
      speak(cameraCap.unavailableReason);
      return;
    }
    setViewMode(prev => (prev === 'POV' ? 'Rider' : 'POV'));
  };

  const { gameState, score, level, topScore, isPaused } = useGameEngine(
    canvasRef,
    selectedGoat,
    selectedRider,
    {
      pausedOutside: showAd,
      announcePoints,
      visualPreferences: visualPrefs,
      keyboardLayout,
      viewMode,
      onToggleViewMode: handleToggleViewMode,
      onExitToMenu: () => {
        const escapeDecision = AIDomCoordinator.evaluateEscapeHierarchy({
          hasOpenModal: showAd,
          hasOpenMenuBarPopover: openMenu !== null,
          activeScreen: 'play_area'
        });
        if (escapeDecision.action === 'close_modal') {
          setShowAd(false);
          if (escapeDecision.restoreStageFocus) {
            restoreGameFocus(containerRef.current);
          }
          return;
        }
        if (escapeDecision.action === 'close_menu_bar') {
          setOpenMenu(null);
          if (escapeDecision.restoreStageFocus) {
            restoreGameFocus(containerRef.current);
          }
          return;
        }
        onBack();
      }
    }
  );

  const prevLevel = useRef(level);

  useEffect(() => {
    AIDomCoordinator.activateScreen(showAd ? 'interstitial_ad' : 'play_area');
  }, [showAd]);

  useEffect(() => {
    const syncViewport = () => {
      setViewportPlan(AIDomCoordinator.computePlayViewportPlan(rotateView));
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, [rotateView]);

  // Close open menu bar popover cleanly when clicking outside menu bar
  useEffect(() => {
    const handleOutsideClick = (ev: MouseEvent) => {
      if (openMenu && menuBarRef.current && !menuBarRef.current.contains(ev.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [openMenu]);

  // Restore focus cleanly via System/Dom whenever entering play or closing an interstitial ad
  useEffect(() => {
    if (!showAd) {
      restoreGameFocus(containerRef.current);
    }
  }, [showAd]);

  useEffect(() => {
    if (shouldTriggerInterstitialAd(level, prevLevel.current)) {
      setShowAd(true);
      prevLevel.current = level;
    }
  }, [level]);

  const handleSoundLevelChange = (nextPct: number) => {
    const clamped = clampMasterVolumePercent(nextPct);
    setSoundLevel(clamped);
    SFXManager.resumeAudio();
    SFXManager.setMasterVolume(clamped / 100);
  };

  const toggleMenuDropdown = (menuId: Exclude<MenuBarOpenId, null>, e: React.MouseEvent<HTMLButtonElement>) => {
    setOpenMenu(prev => (prev === menuId ? null : menuId));
    if (e.detail > 0) {
      e.currentTarget.focus();
    }
  };

  const handleSelectDimension = (dim: VisualDimensionMode, e: React.MouseEvent<HTMLButtonElement>) => {
    setVisualPrefs(prev => {
      const { nextPrefs, announcement } = applyDimensionSelection(prev, dim);
      speak(announcement);
      return nextPrefs;
    });
    if (e.detail > 0) {
      AIDomCoordinator.arbitrateToolbarInteraction(e.currentTarget, containerRef.current);
    }
  };

  const handleSelectColorMode = (colorMode: VisualColorMode, e: React.MouseEvent<HTMLButtonElement>) => {
    setVisualPrefs(prev => {
      const { nextPrefs, announcement } = applyColorSelection(prev, colorMode);
      speak(announcement);
      return nextPrefs;
    });
    if (e.detail > 0) {
      AIDomCoordinator.arbitrateToolbarInteraction(e.currentTarget, containerRef.current);
    }
  };

  const handleSelectMonochromeVariant = (variant: MonochromeVariant, e: React.MouseEvent<HTMLButtonElement>) => {
    setVisualPrefs(prev => {
      const { nextPrefs, announcement } = applyMonochromeVariantSelection(prev, variant);
      speak(announcement);
      return nextPrefs;
    });
    if (e.detail > 0) {
      AIDomCoordinator.arbitrateToolbarInteraction(e.currentTarget, containerRef.current);
    }
  };

  const handleToggleDotMatrix = (e: React.MouseEvent<HTMLButtonElement>) => {
    setVisualPrefs(prev => {
      const { nextPrefs, announcement } = toggleDotMatrixSelection(prev);
      speak(announcement);
      return nextPrefs;
    });
    if (e.detail > 0) {
      AIDomCoordinator.arbitrateToolbarInteraction(e.currentTarget, containerRef.current);
    }
  };

  const handleSelectTrackMode = (mode: BgmTrackMode, e: React.MouseEvent<HTMLButtonElement>) => {
    BGMManager.setTrackMode(mode);
    setBgmTrackMode(mode);
    const meta = BGM_TRACK_OPTIONS.find(t => t.id === mode);
    if (meta) speak(meta.announcement);
    if (e.detail > 0) {
      AIDomCoordinator.arbitrateToolbarInteraction(e.currentTarget, containerRef.current);
    }
  };

  const handleToggleLayout = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: KeyboardLayoutMode = keyboardLayout === 'primary' ? 'secondary' : 'primary';
    setKeyboardLayout(next);
    speak(
      next === 'primary'
        ? 'Switched to Standard keyboard layout.'
        : 'Switched to Secondary keyboard layout.'
    );
    if (e.detail > 0) {
      AIDomCoordinator.arbitrateToolbarInteraction(e.currentTarget, containerRef.current);
    }
  };

  const handleTogglePointAnnouncements = (e: React.MouseEvent<HTMLButtonElement>) => {
    setAnnouncePoints(prev => {
      const next = !prev;
      speak(next ? 'Point announcements enabled.' : 'Point announcements muted.');
      return next;
    });
    if (e.detail > 0) {
      AIDomCoordinator.arbitrateToolbarInteraction(e.currentTarget, containerRef.current);
    }
  };

  const handleSelectViewMode = (target: ViewMode, e: React.MouseEvent<HTMLButtonElement>) => {
    if (target === 'Rider' && !canUseRiderView) {
      speak(cameraCap.unavailableReason);
      return;
    }
    setViewMode(target);
    speak(
      target === 'Rider'
        ? `Switched to Rider view riding with ${selectedRider?.name || 'Rider'}.`
        : 'Switched to first-person POV view.'
    );
    setOpenMenu(null);
    if (e.detail > 0) {
      AIDomCoordinator.arbitrateToolbarInteraction(e.currentTarget, containerRef.current);
    }
  };

  const visualsSummaryLabel = buildVisualsSummaryLabel(visualPrefs);
  const hudModel = buildPlayAreaHudModel({
    level,
    score,
    topScore,
    speed: gameState.speed,
    cruiseControl: gameState.cruiseControl,
    isPaused
  });
  const controlHints = resolvePlayAreaControlHints(keyboardLayout);

  return (
    <div
      className={`Play_Area ${
        viewportPlan.isPortrait ? 'min-h-[100dvh]' : 'h-[100dvh] max-h-[100dvh]'
      } flex flex-col bg-black overflow-hidden relative`}
    >
      {showAd && <InterstitialAd level={level} onComplete={() => setShowAd(false)} />}

      <header className="p-4 [@media(max-height:860px)]:px-4 [@media(max-height:860px)]:py-2 [@media(max-height:520px)]:py-1 border-b border-white/10 flex justify-between items-center z-10 shrink-0">
        <h1>
          <a
            href="#"
            onClick={e => {
              e.preventDefault();
              onBack();
            }}
            className="text-white hover:text-blue-400 text-2xl [@media(max-height:520px)]:text-lg font-serif font-black uppercase leading-[0.8] tracking-tighter inline-block"
          >
            Goat Ride<br />Adventure
          </a>
        </h1>
        {viewportPlan.isPortrait && (
          <button
            id="rotate-layout-btn"
            type="button"
            onClick={() => setRotateView(prev => !prev)}
            className="bg-zinc-900 border border-white/20 text-white px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider hover:bg-zinc-800 transition-all focus:outline-none focus:ring-1 focus:ring-white/40"
          >
            {rotateView ? 'Fit Screen' : 'Full Rotate'}
          </button>
        )}
      </header>

      <main className="flex-1 min-h-0 flex flex-col p-4 md:p-8 [@media(max-height:860px)]:p-2 [@media(max-height:520px)]:p-1" role="main" aria-label="Goat Ride Adventure Game View">
        <div
          className={`Game_Screen_Surround flex flex-col max-w-6xl mx-auto w-full border-4 border-white/20 bg-black transition-all duration-300 ${viewportPlan.frameClassName}`}
        >
          {/* ORGANIZED UNCLUTTERED MENU BAR ABOVE THE HUD */}
          <nav
            ref={menuBarRef}
            aria-label="Game Menu Bar"
            className="Menu_Bar relative px-4 py-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1 bg-zinc-950 border-b border-white/15 flex flex-wrap items-center justify-between gap-3 [@media(max-height:520px)]:gap-1.5 text-xs font-mono text-white z-30 shrink-0"
          >
            <div className="flex flex-wrap items-center gap-2">
              {/* 1. VISUALS PREFERENCES MENU */}
              <div className="relative">
                <button
                  id="menu-visuals-preferences-btn"
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={openMenu === 'visuals'}
                  onClick={e => toggleMenuDropdown('visuals', e)}
                  className={`px-3 py-1.5 border uppercase tracking-wider transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                    openMenu === 'visuals'
                      ? 'bg-amber-950/70 border-amber-400 text-amber-200'
                      : 'bg-zinc-900 border-white/20 hover:bg-zinc-800 text-amber-300'
                  }`}
                >
                  {visualsSummaryLabel}
                </button>

                {openMenu === 'visuals' && (
                  <div
                    role="region"
                    aria-label="Visuals Preferences Menu"
                    className="absolute left-0 top-full mt-1 w-80 md:w-96 bg-zinc-950 border-2 border-white/25 shadow-2xl p-3 space-y-3 z-50"
                  >
                    <div>
                      <div className="text-[10px] uppercase tracking-widest text-zinc-400 mb-1.5">
                        Render Dimension &amp; Style
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {DIMENSION_OPTIONS.map(opt => {
                          const active = visualPrefs.dimensionMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={active}
                              onClick={e => handleSelectDimension(opt.id, e)}
                              className={`px-2.5 py-1.5 text-left border uppercase tracking-wider text-[11px] transition-colors ${
                                active
                                  ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                                  : 'bg-zinc-900 border-white/15 text-zinc-300 hover:bg-zinc-800'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {visualPrefs.dimensionMode === 'pixelations' && (
                      <div className="pt-2 border-t border-white/10">
                        <div className="text-[10px] uppercase tracking-widest text-amber-300 mb-1.5">
                          Pixelations Options (Full Color Default)
                        </div>
                        <button
                          id="visuals-dot-matrix-btn"
                          type="button"
                          aria-pressed={visualPrefs.dotMatrix}
                          onClick={handleToggleDotMatrix}
                          className={`w-full px-2.5 py-1.5 border uppercase tracking-wider text-[11px] transition-colors ${
                            visualPrefs.dotMatrix
                              ? 'bg-emerald-900/60 border-emerald-400 text-emerald-200 font-bold'
                              : 'bg-zinc-900 border-white/20 text-zinc-300 hover:bg-zinc-800'
                          }`}
                        >
                          Dot Matrix: {visualPrefs.dotMatrix ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    )}

                    <div className="pt-2 border-t border-white/10">
                      <div className="text-[10px] uppercase tracking-widest text-zinc-400 mb-1.5">
                        Color &amp; Palette Mode
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {COLOR_OPTIONS.map(opt => {
                          const active = visualPrefs.colorMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              id={`visuals-color-${opt.id}-btn`}
                              type="button"
                              aria-pressed={active}
                              onClick={e => handleSelectColorMode(opt.id, e)}
                              className={`px-2.5 py-1.5 text-left border uppercase tracking-wider text-[11px] transition-colors ${
                                active
                                  ? 'bg-sky-500/25 border-sky-400 text-sky-200 font-bold'
                                  : 'bg-zinc-900 border-white/15 text-zinc-300 hover:bg-zinc-800'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {visualPrefs.colorMode === 'monochrome' && (
                      <div className="pt-2 border-t border-white/10">
                        <div className="text-[10px] uppercase tracking-widest text-emerald-300 mb-1.5">
                          Monochrome Phosphor Options
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {MONOCHROME_OPTIONS.map(opt => {
                            const active = visualPrefs.monochromeVariant === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                aria-pressed={active}
                                onClick={e => handleSelectMonochromeVariant(opt.id, e)}
                                className={`px-2 py-1.5 text-left border uppercase tracking-wider text-[10px] transition-colors ${
                                  active
                                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold'
                                    : 'bg-zinc-900 border-white/15 text-zinc-300 hover:bg-zinc-800'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          restoreGameFocus(containerRef.current);
                        }}
                        className="px-2.5 py-1 bg-zinc-800 border border-white/20 text-zinc-200 uppercase text-[10px] hover:bg-zinc-700"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. TOOLBOX MENU (houses Sound submenu w/ 95% default master volume slider + Points Audio + Layout) */}
              <div className="relative">
                <button
                  id="menu-toolbox-btn"
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={openMenu === 'toolbox'}
                  onClick={e => toggleMenuDropdown('toolbox', e)}
                  className={`px-3 py-1.5 border uppercase tracking-wider transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400 ${
                    openMenu === 'toolbox'
                      ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                      : 'bg-zinc-900 border-white/20 hover:bg-zinc-800 text-emerald-300'
                  }`}
                >
                  Toolbox (Sound: {soundLevel}%)
                </button>

                {openMenu === 'toolbox' && (
                  <div
                    role="region"
                    aria-label="Toolbox Menu"
                    className="absolute left-0 top-full mt-1 w-80 bg-zinc-950 border-2 border-white/25 shadow-2xl p-3 space-y-3 z-50"
                  >
                    {/* Sound Submenu */}
                    <div className="space-y-2 pb-2 border-b border-white/10">
                      <div className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold">
                        Sound Submenu
                      </div>

                      <div className="flex flex-col gap-1.5 bg-zinc-900 p-2 border border-white/15">
                        <div className="flex justify-between items-center text-[11px]">
                          <label htmlFor={DOM_ELEMENT_IDS.MENU_SOUND_SLIDER} className="uppercase tracking-wider text-zinc-200">
                            Master Volume
                          </label>
                          <span className="text-emerald-300 font-bold">{soundLevel}%</span>
                        </div>
                        <input
                          id={DOM_ELEMENT_IDS.MENU_SOUND_SLIDER}
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={soundLevel}
                          onChange={e => handleSoundLevelChange(Number(e.target.value))}
                          onPointerUp={e => AIDomCoordinator.arbitrateToolbarInteraction(e.currentTarget, containerRef.current)}
                          aria-label="Master volume percentage"
                          className="w-full accent-emerald-400 cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="text-[10px] uppercase tracking-wider text-zinc-400">
                          Procedural BGM Track
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {BGM_TRACK_OPTIONS.map(opt => (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={bgmTrackMode === opt.id}
                              onClick={e => handleSelectTrackMode(opt.id, e)}
                              className={`px-2 py-1.5 border uppercase text-[10px] ${
                                bgmTrackMode === opt.id
                                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold'
                                  : 'bg-zinc-900 border-white/15 text-zinc-300 hover:bg-zinc-800'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        id="menu-toggle-points-btn"
                        type="button"
                        aria-pressed={announcePoints}
                        onClick={handleTogglePointAnnouncements}
                        className={`w-full px-2.5 py-1.5 border uppercase tracking-wider text-[11px] transition-colors ${
                          announcePoints
                            ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300 font-bold'
                            : 'bg-zinc-900 border-white/20 text-zinc-400 hover:text-white'
                        }`}
                      >
                        Points Audio: {announcePoints ? 'ON' : 'OFF'}
                      </button>
                    </div>

                    {/* Keyboard Layout Sub-control */}
                    <div className="space-y-1.5">
                      <div className="text-[10px] uppercase tracking-widest text-sky-400 font-bold">
                        Keyboard Controls
                      </div>
                      <button
                        id="menu-toggle-layout-btn"
                        type="button"
                        onClick={handleToggleLayout}
                        className="w-full px-2.5 py-1.5 bg-zinc-900 border border-white/20 hover:bg-zinc-800 text-sky-300 uppercase tracking-wider text-[11px] transition-colors"
                      >
                        Layout: {keyboardLayout === 'primary' ? 'Standard' : 'Secondary'}
                      </button>
                    </div>

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          restoreGameFocus(containerRef.current);
                        }}
                        className="px-2.5 py-1 bg-zinc-800 border border-white/20 text-zinc-200 uppercase text-[10px] hover:bg-zinc-700"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. VIEW MENU (houses POV / Rider view switch) */}
              <div className="relative">
                <button
                  id="menu-view-btn"
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={openMenu === 'view'}
                  onClick={e => toggleMenuDropdown('view', e)}
                  className={`px-3 py-1.5 border uppercase tracking-wider transition-colors focus:outline-none focus:ring-2 focus:ring-pink-400 ${
                    openMenu === 'view'
                      ? 'bg-pink-950/70 border-pink-400 text-pink-200'
                      : 'bg-zinc-900 border-white/20 hover:bg-zinc-800 text-pink-300'
                  }`}
                >
                  View: {cameraCap.resolvedViewLabel}
                </button>

                {openMenu === 'view' && (
                  <div
                    role="region"
                    aria-label="View Camera Menu"
                    className="absolute left-0 top-full mt-1 w-60 bg-zinc-950 border-2 border-white/25 shadow-2xl p-3 space-y-2 z-50"
                  >
                    <div className="text-[10px] uppercase tracking-widest text-pink-400 font-bold">
                      Camera Perspective
                    </div>
                    <button
                      type="button"
                      aria-pressed={viewMode === 'POV'}
                      onClick={e => handleSelectViewMode('POV', e)}
                      className={`w-full px-2.5 py-1.5 text-left border uppercase tracking-wider text-[11px] ${
                        viewMode === 'POV'
                          ? 'bg-pink-500/25 border-pink-400 text-pink-200 font-bold'
                          : 'bg-zinc-900 border-white/15 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      POV (First-Person)
                    </button>
                    <button
                      type="button"
                      disabled={!canUseRiderView}
                      aria-pressed={viewMode === 'Rider'}
                      onClick={e => handleSelectViewMode('Rider', e)}
                      className={`w-full px-2.5 py-1.5 text-left border uppercase tracking-wider text-[11px] ${
                        !canUseRiderView
                          ? 'bg-zinc-950 border-white/10 text-zinc-600 cursor-not-allowed'
                          : viewMode === 'Rider'
                            ? 'bg-pink-500/25 border-pink-400 text-pink-200 font-bold'
                            : 'bg-zinc-900 border-white/15 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      Rider View {selectedRider ? `(${selectedRider.name})` : ''}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              id="menu-exit-btn"
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 bg-zinc-900 border border-white/20 hover:bg-red-950/60 hover:border-red-500/50 text-zinc-200 uppercase tracking-wider transition-colors focus:outline-none focus:ring-2 focus:ring-red-400"
            >
              Exit (Esc)
            </button>
          </nav>

          {/* HUD Bar */}
          <div
            className="HUD_Bar p-4 [@media(max-height:860px)]:px-4 [@media(max-height:860px)]:py-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1 flex flex-wrap justify-between items-center gap-4 [@media(max-height:520px)]:gap-2 text-xl [@media(max-height:860px)]:text-base [@media(max-height:520px)]:text-xs font-serif font-black uppercase border-b border-white/10 shrink-0"
            style={{ color: '#FFFFFF', backgroundColor: '#000000' }}
          >
            <div className="flex gap-8 [@media(max-height:520px)]:gap-4">
              <div>{hudModel.levelText}</div>
              <div>Score: {hudModel.formattedScore}</div>
            </div>
            <div className="flex flex-col items-center">
              <div
                className="text-[10px] uppercase tracking-tighter"
                style={{ color: '#FF4500' }}
              >
                Top Score: {hudModel.formattedTopScore}
              </div>
              {hudModel.isPaused && (
                <div className="text-[11px] font-mono tracking-widest text-amber-400 mt-0.5">
                  {hudModel.pauseBadgeText}
                </div>
              )}
            </div>
            <div className="flex gap-6 [@media(max-height:520px)]:gap-3 items-center">
              <div>Speed: {hudModel.speedMph} MPH</div>
              <div className={hudModel.cruiseActive ? 'text-blue-400' : 'text-gray-500'}>
                {hudModel.cruiseLabel}
              </div>
            </div>
          </div>

          <div
            id={DOM_ELEMENT_IDS.GAME_CONTAINER}
            ref={containerRef}
            tabIndex={0}
            onClick={() => restoreGameFocus(containerRef.current)}
            className="Outer_Animation_Screen flex-1 min-h-0 bg-black relative focus:outline-none h-full"
          >
            <canvas
              ref={canvasRef}
              id={DOM_ELEMENT_IDS.GAME_CANVAS}
              role="img"
              aria-label="Interactive game area. Use Arrow keys or WASD in Secondary layout to move and Space or E to jump over obstacles. Current level and score are shown in the HUD above."
              className="Animation_Screen w-full h-full block"
              style={{ backgroundColor: 'Black' }}
            />

            {/* Updated On-screen controls hints governed by Category/Keyboards_and_Controllers */}
            <div className="pointer-events-none absolute bottom-4 left-4 [@media(max-height:520px)]:bottom-1.5 [@media(max-height:520px)]:left-1.5 text-[10px] [@media(max-height:520px)]:text-[9px] text-white/40 uppercase tracking-widest space-y-1 [@media(max-height:520px)]:space-y-0.5 font-mono bg-black/50 px-2.5 py-2 [@media(max-height:520px)]:px-1.5 [@media(max-height:520px)]:py-1 rounded">
              {controlHints.map((hintLine, idx) => (
                <p key={idx}>{hintLine}</p>
              ))}
            </div>
          </div>
        </div>

        {viewportPlan.shouldShowPortraitHelper && (
          <div className="Portrait_Controls_Helper mt-auto p-4 bg-zinc-950/80 border border-white/10 rounded-md text-xs text-white/60 font-mono text-center">
            <p className="font-bold text-white mb-1 uppercase tracking-wider text-[11px]">Portrait View Optimized</p>
            <p>The native landscape goat track is fitted on the upper portion of your screen.</p>
            <p className="mt-1">
              Tap <strong className="text-blue-400">"Full Rotate"</strong> at the top to fill screen sideways.
            </p>
          </div>
        )}
      </main>

      <footer className="p-4 [@media(max-height:860px)]:py-1.5 [@media(max-height:520px)]:hidden text-center text-white/20 text-[10px] uppercase tracking-widest font-mono shrink-0">
        High-Fidelity N64 Simulation Mode
      </footer>
    </div>
  );
}
