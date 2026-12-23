import { RefObject, useEffect, useRef, useState } from 'react';
import {
  GameEnvironment,
  GameStateStatus,
  KeyboardLayoutMode,
  Obstacle,
  PlayerState,
  ComputerOpponent,
  TreatItem,
  RiderCharacter,
  ViewMode,
  VisualMode,
  VisualPreferences
} from './types';
import { renderFrame } from '../Visuals/Renderer';
import { cancelSpeech, speak } from '../Sound/TTS/TTSService';
import { SFXManager } from '../Sound/SFX/SFXManager';
import { BGMManager } from '../Sound/BGM/BGMManager';

import { ALL_GOATS, getAvailableGoats } from '../../Characters/Goats';
import { PredictorEngine } from '../../In-Game_AI/PredictorEngine';
import { IndexedDBStore } from './IndexedDBStore';
import { getLevelConfig, generateObstacleAtDistance, generateTreatAtDistance } from '../../World/_Wildcard_/Levels';
import {
  AIDomCoordinator,
  computeOpponentDecision,
  accessibilityEngine,
  evaluateContinuousControlInput,
  generatePointGainAnnouncement,
  resolveDiscreteKeyboardCommand,
  resolveBiometricGoatKinematics,
  evaluateBiometricGoatGait,
  evaluateObstacleDetection,
  resolveAmbientDroneProfile
} from '../AI/In-Game';
import { guardGameKeyScrolling } from '../Dom';
import {
  AssemblyRuntimeGovernor,
  PythonVariantEngine,
  RustEngineStabilizer,
  GoEnginePipeline,
  REngineAnalyzer
} from '../Engine';

export interface UseGameEngineOptions {
  pausedOutside?: boolean;
  announcePoints?: boolean;
  visualMode?: VisualMode;
  visualPreferences?: VisualPreferences;
  keyboardLayout?: KeyboardLayoutMode;
  viewMode?: ViewMode;
  onToggleViewMode?: () => void;
  onExitToMenu?: () => void;
}

const INITIAL_PLAYER: PlayerState = {
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  rotation: 0,
  speed: 0,
  targetSpeed: 0,
  isJumping: false,
  cruiseControl: false,
  goatId: 'white_standard',
  viewMode: 'POV',
  characteristics: ALL_GOATS['white_standard']
};

export function useGameEngine(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  goatId: string,
  selectedRider: RiderCharacter | null = null,
  optionsOrPausedOutside: boolean | UseGameEngineOptions = false
) {
  const opts: UseGameEngineOptions =
    typeof optionsOrPausedOutside === 'boolean'
      ? { pausedOutside: optionsOrPausedOutside }
      : optionsOrPausedOutside;

  const pausedOutside = !!opts.pausedOutside;
  const announcePoints = opts.announcePoints ?? true;
  const visualMode: VisualMode = opts.visualMode ?? 'standard';
  const visualPreferences: VisualPreferences | undefined = opts.visualPreferences;
  const keyboardLayout: KeyboardLayoutMode = opts.keyboardLayout ?? 'primary';
  const viewMode: ViewMode = opts.viewMode ?? 'POV';

  const availableGoats = getAvailableGoats();
  const initialChar = availableGoats[goatId] || ALL_GOATS[goatId] || ALL_GOATS['white_standard'];

  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0n);
  const [topScore, setTopScore] = useState(200000n);
  const [countdownText, setCountdownText] = useState<string | null>('3');
  const [player, setPlayer] = useState<PlayerState>({
    ...INITIAL_PLAYER,
    goatId,
    viewMode,
    characteristics: initialChar,
    rider: selectedRider || undefined
  });
  const [status, setStatus] = useState<GameStateStatus>(GameStateStatus.PLAYING);
  const [isPaused, setIsPaused] = useState(false);

  const playerRef = useRef<PlayerState & { rider?: RiderCharacter | null }>({
    ...INITIAL_PLAYER,
    goatId,
    viewMode,
    characteristics: initialChar,
    rider: selectedRider
  });
  const isPausedRef = useRef(false);
  const pausedOutsideRef = useRef(pausedOutside);
  const announcePointsRef = useRef(announcePoints);
  const visualModeRef = useRef<VisualMode>(visualMode);
  const visualPreferencesRef = useRef<VisualPreferences | undefined>(visualPreferences);
  const layoutRef = useRef<KeyboardLayoutMode>(keyboardLayout);
  const viewModeRef = useRef<ViewMode>(viewMode);
  const countdownTextRef = useRef<string | null>('3');
  const onToggleViewModeRef = useRef(opts.onToggleViewMode);
  const onExitToMenuRef = useRef(opts.onExitToMenu);

  const welcomeActiveRef = useRef(true);
  const announcedLevelRef = useRef<number>(0);
  const introTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const levelRef = useRef(1);
  const scoreRef = useRef(0n);
  const topScoreRef = useRef(200000n);
  const lastSyncedHudRef = useRef<{ speedMph: number; cruiseControl: boolean }>({
    speedMph: 0,
    cruiseControl: false
  });
  const lastSyncedScoreRef = useRef<bigint>(0n);
  const cachedAiModelRef = useRef(PredictorEngine.getModel());
  const requestRef = useRef<number>(null);
  const keys = useRef<Set<string>>(new Set());
  const distanceRef = useRef(0);
  const obstaclesRef = useRef<Obstacle[]>([]);
  const treatsRef = useRef<TreatItem[]>([]);
  const lastSpawnRef = useRef(0);
  const lastTreatSpawnRef = useRef(0);
  const frameRef = useRef(0);
  const lastFrameTimeMsRef = useRef<number | null>(null);
  const jumpBufferUntilMsRef = useRef<number>(0);
  const lastAmbientMsRef = useRef<number>(0);
  const comboCountRef = useRef(0);
  const farmAmbienceRef = useRef<{ gain: GainNode; source: AudioBufferSourceNode } | null>(null);
  const opponentsRef = useRef<ComputerOpponent[]>([]);
  const assemblyGovernorRef = useRef<AssemblyRuntimeGovernor | null>(null);
  const pythonVariantEngineRef = useRef<PythonVariantEngine | null>(null);
  const rustStabilizerRef = useRef<RustEngineStabilizer | null>(null);
  const goPipelineRef = useRef<GoEnginePipeline | null>(null);
  const rAnalyzerRef = useRef<REngineAnalyzer | null>(null);
  if (!assemblyGovernorRef.current) assemblyGovernorRef.current = new AssemblyRuntimeGovernor();
  if (!pythonVariantEngineRef.current) pythonVariantEngineRef.current = new PythonVariantEngine();
  if (!rustStabilizerRef.current) rustStabilizerRef.current = new RustEngineStabilizer();
  if (!goPipelineRef.current) goPipelineRef.current = new GoEnginePipeline(32);
  if (!rAnalyzerRef.current) rAnalyzerRef.current = new REngineAnalyzer(64);

  const tapStateRef = useRef<{
    key: string;
    count: number;
    timer: ReturnType<typeof setTimeout> | null;
  }>({ key: '', count: 0, timer: null });

  pausedOutsideRef.current = pausedOutside;
  announcePointsRef.current = announcePoints;
  visualModeRef.current = visualMode;
  visualPreferencesRef.current = visualPreferences;
  layoutRef.current = keyboardLayout;
  viewModeRef.current = viewMode;
  playerRef.current.viewMode = viewMode;
  onToggleViewModeRef.current = opts.onToggleViewMode;
  onExitToMenuRef.current = opts.onExitToMenu;

  if (opponentsRef.current.length === 0) {
    opponentsRef.current = [
      { id: 'opp_pip', name: 'Pip', x: -300, y: 0, z: 300, speed: 1.8, color: '#AB47BC', size: 'small', targetLane: -3, isJumping: false, vy: 0, reactionTime: 35, style: 'cautious' },
      { id: 'opp_gideon', name: 'Gideon', x: -200, y: 0, z: 350, speed: 1.9, color: '#EF5350', size: 'large', targetLane: -2, isJumping: false, vy: 0, reactionTime: 35, style: 'cautious' },
      { id: 'opp_clover', name: 'Clover', x: -100, y: 0, z: 450, speed: 2.1, color: '#66BB6A', size: 'small', targetLane: -1, isJumping: false, vy: 0, reactionTime: 20, style: 'aggressive' },
      { id: 'opp_abigay_jr', name: 'Abigay Jr.', x: 0, y: 0, z: 400, speed: 2.0, color: '#42A5F5', size: 'large', targetLane: 0, isJumping: false, vy: 0, reactionTime: 25, style: 'steady' },
      { id: 'opp_luna_bear', name: 'Luna Bear', x: 100, y: 0, z: 250, speed: 2.0, color: '#EC407A', size: 'largest', targetLane: 1, isJumping: false, vy: 0, reactionTime: 25, style: 'steady' },
      { id: 'opp_buster', name: 'Buster', x: 200, y: 0, z: 150, speed: 2.3, color: '#26A69A', size: 'small', targetLane: 2, isJumping: false, vy: 0, reactionTime: 40, style: 'aggressive' },
      { id: 'opp_barnaby', name: 'Barnaby', x: 300, y: 0, z: 200, speed: 2.2, color: '#FFB74D', size: 'largest', targetLane: 3, isJumping: false, vy: 0, reactionTime: 50, style: 'aggressive' }
    ];
  }

  useEffect(() => {
    const goatsMap = getAvailableGoats();
    const data = goatsMap[goatId] || ALL_GOATS[goatId] || ALL_GOATS['white_standard'];
    playerRef.current.goatId = goatId;
    playerRef.current.characteristics = data;
    playerRef.current.rider = selectedRider;
    playerRef.current.viewMode = viewMode;
    playerRef.current.gaitPhase = 0;
    playerRef.current.gaitState = 'rest';
    playerRef.current.strideFrequencyHz = 0;
    lastFrameTimeMsRef.current = null;
    setPlayer({ ...playerRef.current });
  }, [goatId, selectedRider, viewMode]);

  const clearIntroTimers = () => {
    introTimersRef.current.forEach(t => clearTimeout(t));
    introTimersRef.current = [];
  };

  useEffect(() => {
    BGMManager.setPaused(pausedOutside || isPaused);
    if (pausedOutside) {
      keys.current.clear();
      cancelSpeech();
    }
  }, [pausedOutside, isPaused]);

  // Level Setup + StrictMode-safe Paced 3-Second Countdown using Accessibility AI
  useEffect(() => {
    if (pausedOutside) {
      return;
    }

    if (announcedLevelRef.current === level) {
      return;
    }
    announcedLevelRef.current = level;

    let isDisposed = false;
    let countdownStarted = false;

    const hasApiKey = typeof window !== 'undefined' && !!localStorage.getItem('FDF_AI_API_KEY');
    const env = getEnvironment(level, hasApiKey);
    const lvlCfg = getLevelConfig(level);

    clearIntroTimers();
    welcomeActiveRef.current = true;
    countdownTextRef.current = '3';
    setCountdownText('3');

    BGMManager.playTheme(env, level);
    SFXManager.setEnvironment(env);
    if (level > 1) {
      SFXManager.playLevelUp();
    }

    if (env === 'farm') {
      if (!farmAmbienceRef.current) {
        farmAmbienceRef.current = SFXManager.playFarmBlendedAmbience();
      }
    } else if (farmAmbienceRef.current) {
      try {
        const { gain, source } = farmAmbienceRef.current;
        const now = gain.context.currentTime;
        gain.gain.linearRampToValueAtTime(0, now + 1.5);
        source.stop(now + 1.5);
      } catch {}
      farmAmbienceRef.current = null;
    }

    obstaclesRef.current = [];
    treatsRef.current = [];
    lastSpawnRef.current = 0;
    lastTreatSpawnRef.current = 0;

    opponentsRef.current.forEach(opp => {
      opp.reactionTime = Math.max(
        5,
        (opp.style === 'cautious' ? 35 : opp.style === 'steady' ? 25 : 50) - Math.floor(level * 0.8)
      );
    });

    const welcomeMsg = accessibilityEngine.generateWelcomeMessage({
      level,
      environment: env,
      goatName: playerRef.current.characteristics.name,
      riderName: playerRef.current.rider?.name,
      courseLengthFeet: lvlCfg.courseLength
    });

    const startCountdown = () => {
      if (isDisposed || pausedOutsideRef.current || countdownStarted) return;
      countdownStarted = true;
      clearIntroTimers();

      const scheduleStep = (delayMs: number, fn: () => void) => {
        const id = setTimeout(() => {
          if (!isDisposed && !pausedOutsideRef.current) {
            fn();
          }
        }, delayMs);
        introTimersRef.current.push(id);
      };

      // Step 3 (t = 0ms)
      countdownTextRef.current = '3';
      setCountdownText('3');
      SFXManager.playCountdownTick(false);
      speak('3', undefined, { rate: 1.0 });

      // Step 2 (t = 1000ms)
      scheduleStep(1000, () => {
        countdownTextRef.current = '2';
        setCountdownText('2');
        SFXManager.playCountdownTick(false);
        speak('2', undefined, { rate: 1.0 });
      });

      // Step 1 (t = 2000ms)
      scheduleStep(2000, () => {
        countdownTextRef.current = '1';
        setCountdownText('1');
        SFXManager.playCountdownTick(false);
        speak('1', undefined, { rate: 1.0 });
      });

      // Step GO! (t = 3000ms) -> unlocks forward motion deterministically
      scheduleStep(3000, () => {
        countdownTextRef.current = 'GO!';
        setCountdownText('GO!');
        SFXManager.playCountdownTick(true);
        speak('Go!', undefined, { rate: 1.1 });
        welcomeActiveRef.current = false;
      });

      scheduleStep(3800, () => {
        countdownTextRef.current = null;
        setCountdownText(null);
      });
    };

    // Absolute failsafe timer guarantees countdown always begins even if speech is silent or cancelled
    const welcomeWatchdog = setTimeout(() => {
      if (!isDisposed && !countdownStarted) {
        startCountdown();
      }
    }, 6500);
    introTimersRef.current.push(welcomeWatchdog);

    speak(welcomeMsg, startCountdown, {
      rate: 1.18,
      onCancel: () => {
        // If user pressed a key during welcome narration, begin the 3s countdown cleanly instead of freezing
        if (!isDisposed && !pausedOutsideRef.current) {
          startCountdown();
        }
      }
    });

    return () => {
      isDisposed = true;
      clearIntroTimers();
      cancelSpeech();
      // Reset guard if StrictMode unmounted before intro completed so Mount #2 re-runs cleanly!
      if (welcomeActiveRef.current) {
        announcedLevelRef.current = 0;
      }
    };
  }, [level, pausedOutside]);

  useEffect(() => {
    const speakPlaceInfo = () => {
      const hasApiKey = typeof window !== 'undefined' && !!localStorage.getItem('FDF_AI_API_KEY');
      const env = getEnvironment(levelRef.current, hasApiKey);
      const lvlCfg = getLevelConfig(levelRef.current);
      const progressFraction = distanceRef.current / Math.max(1, lvlCfg.courseLength);
      speak(
        accessibilityEngine.generatePlaceInfo({
          level: levelRef.current,
          environment: env,
          progressFraction,
          z: playerRef.current.z
        })
      );
    };

    const speakPositionInfo = () => {
      const p = playerRef.current;
      const lane = Math.round(p.x / 100) + 5;
      const lvlCfg = getLevelConfig(levelRef.current);
      const remainingFeet = Math.max(0, Math.round(lvlCfg.courseLength - distanceRef.current));
      speak(
        accessibilityEngine.generatePositionInfo(
          distanceRef.current,
          remainingFeet,
          lane,
          p.x,
          p.z
        )
      );
    };

    const speakHudInfo = () => {
      const p = playerRef.current;
      speak(
        accessibilityEngine.generateHudInfo(
          levelRef.current,
          scoreRef.current,
          topScoreRef.current,
          p.speed,
          p.cruiseControl
        )
      );
    };

    const speakGoatInfo = () => {
      speak(accessibilityEngine.generateGoatInfo(playerRef.current.characteristics));
    };

    const speakRiderDescription = () => {
      speak(accessibilityEngine.generateRiderInfo(playerRef.current.rider));
    };

    const handleMultiTapKey = (tapKey: string) => {
      const state = tapStateRef.current;
      if (state.timer) {
        clearTimeout(state.timer);
        state.timer = null;
      }
      if (state.key !== tapKey) {
        state.key = tapKey;
        state.count = 0;
      }
      state.count += 1;

      if (state.count >= 3) {
        state.count = 0;
        state.key = '';
        speakPositionInfo();
        return;
      }

      state.timer = setTimeout(() => {
        if (state.count === 2) {
          speakPlaceInfo();
        }
        state.count = 0;
        state.key = '';
        state.timer = null;
      }, 380);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (pausedOutsideRef.current) {
        return;
      }

      SFXManager.resumeAudio();
      const domCheck = AIDomCoordinator.handlePlayStageKeyDown(e);
      if (domCheck.shouldIgnoreForForm) {
        return;
      }

      const { command, tapKey } = resolveDiscreteKeyboardCommand(layoutRef.current, e);

      if (command === 'exit_menu') {
        e.preventDefault();
        cancelSpeech();
        onExitToMenuRef.current?.();
        return;
      }

      if (command === 'toggle_pause') {
        isPausedRef.current = !isPausedRef.current;
        lastFrameTimeMsRef.current = null;
        setIsPaused(isPausedRef.current);
        setStatus(isPausedRef.current ? GameStateStatus.PAUSED : GameStateStatus.PLAYING);
        BGMManager.setPaused(isPausedRef.current);
        speak(isPausedRef.current ? 'Game Paused' : 'Resuming Game');
        return;
      }

      if (command === 'hud_info') {
        speakHudInfo();
        return;
      }

      if (command === 'rider_info') {
        speakRiderDescription();
        return;
      }

      if (command === 'goat_info') {
        speakGoatInfo();
        return;
      }

      if (command === 'scan_opponents') {
        const hasApiKey = typeof window !== 'undefined' && !!localStorage.getItem('FDF_AI_API_KEY');
        speak(
          accessibilityEngine.generateOpponentScan(
            opponentsRef.current,
            playerRef.current.z,
            hasApiKey
          )
        );
        return;
      }

      if (command === 'toggle_view') {
        const r = playerRef.current.rider;
        if (r && !r.hasRiderView) {
          speak(`${r.name} supports first-person POV view only.`);
          return;
        }
        onToggleViewModeRef.current?.();
        const nextView: ViewMode = viewModeRef.current === 'POV' ? 'Rider' : 'POV';
        speak(
          nextView === 'Rider'
            ? `Switched to Rider view with ${r ? r.name : 'your rider'} on the goat's back.`
            : 'Switched to forward-facing POV view.'
        );
        return;
      }

      if (command === 'multi_tap_place_position' && tapKey) {
        handleMultiTapKey(tapKey);
        return;
      }

      if (isPausedRef.current) {
        return;
      }

      // Record both code and key so Arrow/WASD work consistently across browsers
      keys.current.add(e.code);
      if (e.key) keys.current.add(e.key);

      if (evaluateContinuousControlInput(layoutRef.current, keys.current).wantsJump) {
        const nowStamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
        jumpBufferUntilMsRef.current = nowStamp + 120;
      }

      const biometricKin = resolveBiometricGoatKinematics(playerRef.current.characteristics, playerRef.current.rider);
      const maxSpeed = biometricKin.maxSpeedUnits;

      if (command === 'cruise_increase') {
        playerRef.current.cruiseControl = true;
        playerRef.current.targetSpeed = Math.min(maxSpeed, Number((playerRef.current.targetSpeed + 0.5).toFixed(2)));
        setPlayer({ ...playerRef.current });
        speak(`Cruise speed set to ${Math.round(playerRef.current.targetSpeed * 10)} miles per hour`);
      }

      if (command === 'cruise_decrease') {
        const nextTarget = Math.max(0, Number((playerRef.current.targetSpeed - 0.5).toFixed(2)));
        playerRef.current.targetSpeed = nextTarget;
        if (nextTarget <= 0) {
          playerRef.current.cruiseControl = false;
          playerRef.current.speed = 0;
          setPlayer({ ...playerRef.current });
          speak('Cruise control stopped. Speed 0 miles per hour.');
        } else {
          playerRef.current.cruiseControl = true;
          setPlayer({ ...playerRef.current });
          speak(`Cruise speed set to ${Math.round(nextTarget * 10)} miles per hour`);
        }
      }

      if (command === 'bleat') {
        SFXManager.playBleat(playerRef.current.characteristics);
      }

      if (command === 'steer_lane_left') {
        const currentLane = Math.round(playerRef.current.x / 100);
        const nextLane = Math.max(-4, currentLane - 1);
        if (nextLane !== currentLane) {
          playerRef.current.x = nextLane * 100;
          playerRef.current.rotation = Math.min(0.3, playerRef.current.rotation + 0.14);
          setPlayer({ ...playerRef.current });
          PredictorEngine.recordLane(nextLane);
          speak(`Lane ${nextLane + 5}`);
        }
      }

      if (command === 'steer_lane_right') {
        const currentLane = Math.round(playerRef.current.x / 100);
        const nextLane = Math.min(3, currentLane + 1);
        if (nextLane !== currentLane) {
          playerRef.current.x = nextLane * 100;
          playerRef.current.rotation = Math.max(-0.3, playerRef.current.rotation - 0.14);
          setPlayer({ ...playerRef.current });
          PredictorEngine.recordLane(nextLane);
          speak(`Lane ${nextLane + 5}`);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      guardGameKeyScrolling(e);
      keys.current.delete(e.code);
      if (e.key) keys.current.delete(e.key);
    };

    const handleBlur = () => {
      keys.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      if (tapStateRef.current.timer) {
        clearTimeout(tapStateRef.current.timer);
      }
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  const updateRef = useRef<() => void>(null as any);
  updateRef.current = () => {
    const p = playerRef.current;
    const hasApiKey = typeof window !== 'undefined' && !!localStorage.getItem('FDF_AI_API_KEY');
    const renderOpts = {
      viewMode: viewModeRef.current,
      visualMode: visualModeRef.current,
      visualPreferences: visualPreferencesRef.current,
      countdownText: countdownTextRef.current,
      rider: p.rider,
      hasApiKey
    };

    if (isPausedRef.current || pausedOutsideRef.current) {
      lastFrameTimeMsRef.current = null;
      if (canvasRef.current) {
        renderFrame(
          canvasRef.current,
          p,
          levelRef.current,
          obstaclesRef.current,
          frameRef.current,
          opponentsRef.current,
          treatsRef.current,
          renderOpts
        );
      }
      return;
    }

    if (welcomeActiveRef.current) {
      lastFrameTimeMsRef.current = null;
      frameRef.current++;
      if (canvasRef.current) {
        renderFrame(
          canvasRef.current,
          p,
          levelRef.current,
          obstaclesRef.current,
          frameRef.current,
          opponentsRef.current,
          treatsRef.current,
          renderOpts
        );
      }
      return;
    }

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const rawDtSec = lastFrameTimeMsRef.current === null ? 1 / 60 : (nowMs - lastFrameTimeMsRef.current) / 1000;
    lastFrameTimeMsRef.current = nowMs;
    const dtSec = Math.max(0.001, Math.min(0.05, Number.isFinite(rawDtSec) ? rawDtSec : 1 / 60));
    const dtFrames60 = dtSec * 60;

    const controlInput = evaluateContinuousControlInput(layoutRef.current, keys.current);
    const { steerLeft, steerRight, accelPressed, brakePressed, wantsJump } = controlInput;

    if (steerLeft) {
      p.rotation = Math.min(0.32, p.rotation + 0.03 * dtFrames60);
    } else if (steerRight) {
      p.rotation = Math.max(-0.32, p.rotation - 0.03 * dtFrames60);
    } else {
      p.rotation *= Math.pow(0.86, dtFrames60);
      if (Math.abs(p.rotation) < 0.005) p.rotation = 0;
    }

    let acceleration = 0;
    if (accelPressed) {
      acceleration = 0.025;
      p.cruiseControl = false;
    } else if (brakePressed) {
      acceleration = -0.05;
      p.cruiseControl = false;
    } else if (!p.cruiseControl) {
      acceleration = -0.01;
    }

    const biometricKin = resolveBiometricGoatKinematics(p.characteristics, p.rider);
    const maxSpeed = biometricKin.maxSpeedUnits;

    if (p.cruiseControl) {
      const clampedTarget = Math.max(0, Math.min(maxSpeed, p.targetSpeed));
      p.targetSpeed = clampedTarget;
      const diff = clampedTarget - p.speed;
      const cruiseAlpha = 1 - Math.pow(1 - 0.12, dtFrames60);
      p.speed = Math.max(0, Math.min(maxSpeed, p.speed + diff * cruiseAlpha));
    } else {
      p.speed = Math.max(0, Math.min(p.speed + acceleration * biometricKin.accelMultiplier * dtFrames60, maxSpeed));
    }

    p.z += p.speed * 2 * dtFrames60;
    distanceRef.current += p.speed * dtFrames60;
    frameRef.current++;
    PredictorEngine.recordSpeed(p.speed);

    const currentLvlConfig = getLevelConfig(levelRef.current);
    const spawnThreshold = currentLvlConfig.spawnThreshold;
    const courseLength = currentLvlConfig.courseLength;

    if (distanceRef.current - lastSpawnRef.current > spawnThreshold) {
      lastSpawnRef.current = distanceRef.current;

      if (distanceRef.current >= 500 && distanceRef.current <= courseLength - 500) {
        const aiModel = PredictorEngine.getModel();
        const spawned = generateObstacleAtDistance(
          levelRef.current,
          distanceRef.current,
          aiModel.playerPreferredLane,
          aiModel.playerStyle
        );
        obstaclesRef.current.push({
          x: spawned.xOffset,
          z: p.z + 1500,
          type: spawned.type,
          width: spawned.width,
          height: spawned.height
        });
        if (obstaclesRef.current.length > 30) obstaclesRef.current.shift();
      }
    }

    if (distanceRef.current - lastTreatSpawnRef.current > spawnThreshold * 1.5) {
      lastTreatSpawnRef.current = distanceRef.current;

      if (distanceRef.current >= 1000 && distanceRef.current <= courseLength - 1000) {
        const spawnedTreat = generateTreatAtDistance(levelRef.current, distanceRef.current);
        treatsRef.current.push({
          x: spawnedTreat.xOffset,
          z: p.z + 1500,
          spec: spawnedTreat.treatSpec
        });
        if (treatsRef.current.length > 20) treatsRef.current.shift();
      }
    }

    obstaclesRef.current.forEach(obs => {
      const obsRes = evaluateObstacleDetection({
        playerX: p.x,
        playerY: p.y,
        playerZ: p.z,
        obstacle: obs,
        frameCount: frameRef.current,
        comboCount: comboCountRef.current,
        hasApiKey
      });

      obs.x = obsRes.nextObstacleX;
      obs.z = obsRes.nextObstacleZ;

      if (obsRes.collided) {
        p.speed *= 0.5;
        p.targetSpeed = Math.max(0, p.targetSpeed * 0.5);
        if (p.targetSpeed <= 0.05) p.cruiseControl = false;
        SFXManager.playFoul();
        speak('Ouch!');
        PredictorEngine.recordCrash();
      }

      if (obsRes.clearedNow) {
        obs.cleared = true;
        comboCountRef.current = obsRes.nextComboCount;
        scoreRef.current += obsRes.bonusPoints;
        SFXManager.playComboSound(comboCountRef.current);

        if (announcePointsRef.current) {
          speak(generatePointGainAnnouncement(obsRes.bonusPoints));
        }
      }

      if (obsRes.shouldEmitApproachAudio) {
        SFXManager.playObstacleApproach(obsRes.approachPan, obsRes.approachDz);
      }
    });

    treatsRef.current.forEach(treat => {
      const dx = p.x - treat.x;
      const dz = p.z - treat.z;
      const laneMatch = Math.abs(dx) < 100;

      if (!treat.collected && Math.abs(dz) < 60 && p.y < 0.2 && laneMatch) {
        treat.collected = true;
        const pts = BigInt(treat.spec.points || 25);
        scoreRef.current += pts;
        p.speed = Math.min(maxSpeed * 1.15, p.speed + 0.5);

        SFXManager.playComboSound(5);
        if (announcePointsRef.current) {
          speak(`Gobbled ${treat.spec.name}! ${generatePointGainAnnouncement(pts)}`);
        } else {
          speak(`Gobbled ${treat.spec.name}!`);
        }
      }
    });

    if (lastAmbientMsRef.current === 0 || nowMs - lastAmbientMsRef.current >= 2000) {
      lastAmbientMsRef.current = nowMs;
      const drone = resolveAmbientDroneProfile(
        levelRef.current,
        currentLvlConfig.environment,
        hasApiKey,
        frameRef.current + Math.floor(p.z)
      );
      drone.harmonics.forEach(freq => SFXManager.playAmbient(freq));
      if (drone.ultraDeepHz !== null) SFXManager.playAmbient(drone.ultraDeepHz);
      if (drone.fifthSubHz !== null) SFXManager.playAmbient(drone.fifthSubHz);
    }

    const jumpRequested = wantsJump || nowMs <= jumpBufferUntilMsRef.current;
    if (jumpRequested && !p.isJumping) {
      jumpBufferUntilMsRef.current = 0;
      p.isJumping = true;
      p.vy = biometricKin.jumpVelocityUnitsPerSec;
      SFXManager.playJump();

      const nearestObs = obstaclesRef.current.find(o => o.z > p.z && !o.cleared);
      if (nearestObs) {
        PredictorEngine.recordJump(nearestObs.z - p.z);
      } else {
        PredictorEngine.recordJump(400);
      }
    }

    if (p.isJumping) {
      p.y += p.vy * dtSec;
      p.vy -= biometricKin.gravityUnitsPerSec2 * dtSec;
      if (p.y <= 0) {
        const landingImpactVy = Math.abs(p.vy);
        p.y = 0;
        p.vy = 0;
        p.isJumping = false;
        comboCountRef.current = 0;
        SFXManager.playLandingClop(p.characteristics, p.rider, landingImpactVy);
      }
    }

    const prevGaitPhase = typeof p.gaitPhase === 'number' && Number.isFinite(p.gaitPhase) ? p.gaitPhase : 0;
    const prevStrideHz = typeof p.strideFrequencyHz === 'number' && Number.isFinite(p.strideFrequencyHz) ? p.strideFrequencyHz : 0;
    const gaitEval = evaluateBiometricGoatGait(p.characteristics, p.speed, p.rider);
    const activeStrideHz = p.isJumping ? 0 : gaitEval.strideFrequencyHz;

    if (assemblyGovernorRef.current && pythonVariantEngineRef.current) {
      const asmStabilized = assemblyGovernorRef.current.stabilizeSimulationFrame({
        x: p.x,
        y: p.y,
        z: p.z,
        vx: p.vx,
        vy: p.vy,
        vz: p.vz,
        speed: p.speed,
        targetSpeed: p.targetSpeed,
        rotation: p.rotation,
        distance: distanceRef.current,
        maxSpeedCap: maxSpeed,
        gaitIntervalMs: gaitEval.clopIntervalMs > 0 ? gaitEval.clopIntervalMs : 300,
        strideFrequencyHz: activeStrideHz,
        dtSec,
        timestampMs: nowMs
      });

      const pyStabilized = pythonVariantEngineRef.current.stabilizeWithPythonVariants({
        x: asmStabilized.x,
        y: asmStabilized.y,
        z: asmStabilized.z,
        vy: asmStabilized.vy,
        speed: asmStabilized.speed,
        targetSpeed: asmStabilized.targetSpeed,
        rotation: asmStabilized.rotation,
        distance: asmStabilized.distance,
        maxSpeedCap: maxSpeed,
        activeObstaclesCount: obstaclesRef.current.length,
        activeTreatsCount: treatsRef.current.length
      });

      p.x = pyStabilized.x;
      p.y = pyStabilized.y;
      p.z = pyStabilized.z;
      p.vy = pyStabilized.vy;
      p.speed = pyStabilized.speed;
      p.targetSpeed = pyStabilized.targetSpeed;
      p.rotation = pyStabilized.rotation;
      distanceRef.current = pyStabilized.distance;
      p.gaitPhase = asmStabilized.gaitPhase;

      if (rustStabilizerRef.current) {
        const rustRes = rustStabilizerRef.current.stabilizeSimulationState({
          x: p.x,
          y: p.y,
          z: p.z,
          vx: p.vx,
          vy: p.vy,
          vz: p.vz,
          speed: p.speed,
          targetSpeed: p.targetSpeed,
          rotation: p.rotation,
          distance: distanceRef.current,
          maxSpeedCap: maxSpeed
        });
        if (rustRes.ok) {
          p.x = rustRes.value.x;
          p.y = rustRes.value.y;
          p.z = rustRes.value.z;
          p.vx = rustRes.value.vx;
          p.vy = rustRes.value.vy;
          p.vz = rustRes.value.vz;
          p.speed = rustRes.value.speed;
          p.targetSpeed = rustRes.value.targetSpeed;
          p.rotation = rustRes.value.rotation;
          distanceRef.current = rustRes.value.distance;
        }
      }

      if (goPipelineRef.current && rAnalyzerRef.current) {
        goPipelineRef.current.dispatchFrame({
          frameIndex: frameRef.current,
          x: p.x,
          y: p.y,
          z: p.z,
          speed: p.speed,
          dtSec
        });
        if (frameRef.current % 12 === 0) {
          goPipelineRef.current.drainTelemetry();
        }
        rAnalyzerRef.current.recordSample(asmStabilized.smoothedDeltaMs, p.speed);
        rAnalyzerRef.current.evaluate();
      }
    } else {
      const rawPhase = prevGaitPhase + activeStrideHz * dtSec;
      p.gaitPhase = rawPhase - Math.floor(rawPhase);
    }

    p.gaitState = gaitEval.gaitState;
    p.strideFrequencyHz = gaitEval.strideFrequencyHz;

    if (!p.isJumping && gaitEval.strideFrequencyHz > 0) {
      const nextPhase = p.gaitPhase ?? 0;
      const wrappedCycle = nextPhase < prevGaitPhase;
      const startedFromRest = prevStrideHz === 0;
      if (wrappedCycle || startedFromRest) {
        SFXManager.playGallop(p.speed, p.characteristics, p.rider);
        p.lastGallopTime = Date.now();
      }
    }

    if (scoreRef.current > topScoreRef.current) {
      topScoreRef.current = scoreRef.current;
      setTopScore(scoreRef.current);
    }

    const nextHudSpeedMph = Math.round(p.speed * 10);
    if (
      nextHudSpeedMph !== lastSyncedHudRef.current.speedMph ||
      p.cruiseControl !== lastSyncedHudRef.current.cruiseControl
    ) {
      lastSyncedHudRef.current = {
        speedMph: nextHudSpeedMph,
        cruiseControl: p.cruiseControl
      };
      setPlayer({ ...p });
    }
    if (scoreRef.current !== lastSyncedScoreRef.current) {
      lastSyncedScoreRef.current = scoreRef.current;
      setScore(scoreRef.current);
    }

    const maxProgression = hasApiKey ? 999999 : 400;
    if (distanceRef.current > courseLength && levelRef.current < maxProgression) {
      distanceRef.current = 0;
      levelRef.current += 1;
      setLevel(levelRef.current);
    }

    if (frameRef.current % 10 === 0) {
      cachedAiModelRef.current = PredictorEngine.getModel();
    }
    const aiModel = cachedAiModelRef.current;
    const adaptiveSpeedFactor = 0.94 + aiModel.cooperationFactor * 0.08;

    opponentsRef.current.forEach(opp => {
      const decision = computeOpponentDecision(
        opp.id,
        opp.x,
        opp.z,
        p.z,
        Math.max(1.2, p.speed * adaptiveSpeedFactor),
        levelRef.current,
        obstaclesRef.current,
        {
          playerX: p.x,
          otherOpponents: opponentsRef.current,
          stumbleTimer: opp.stumbleTimer,
          currentSpeed: opp.speed,
          size: opp.size,
          style: opp.style
        }
      );

      opp.targetLane = decision.targetLane;
      opp.isDrafting = decision.isDrafting;
      opp.isOvertaking = decision.isOvertaking;
      const oppSpeedAlpha = 1 - Math.pow(1 - 0.08, dtFrames60);
      opp.speed += (decision.computedSpeed - opp.speed) * oppSpeedAlpha;
      opp.z += opp.speed * 2 * dtFrames60;

      if (decision.shouldJump && !opp.isJumping) {
        opp.isJumping = true;
        opp.vy = (decision.jumpVy ?? (opp.size === 'small' ? 0.44 : opp.size === 'largest' ? 0.62 : 0.52)) * 60;
      }

      const distToPlayer = opp.z - p.z;
      if (decision.shouldBleat && Math.abs(distToPlayer) < 1200) {
        SFXManager.playBleat(opp.size);
      } else {
        const bleatRate = (0.0004 + Math.min(0.001, levelRef.current * 0.00005)) * dtFrames60;
        if (Math.random() < bleatRate && Math.abs(distToPlayer) < 900) {
          SFXManager.playBleat(opp.size);
        }
      }

      if (opp.stumbleTimer && opp.stumbleTimer > 0) {
        opp.stumbleTimer = Math.max(0, opp.stumbleTimer - dtFrames60);
      }

      const targetX = (opp.targetLane ?? 0) * 100;
      const oppSteerAlpha = 1 - Math.pow(1 - 0.12, dtFrames60);
      opp.x += (targetX - opp.x) * oppSteerAlpha;

      obstaclesRef.current.forEach(obs => {
        const obsDz = obs.z - opp.z;
        const obstacleWidth = (obs.width || 1) * 100;
        const laneMatch = Math.abs(opp.x - obs.x) < obstacleWidth / 2;
        if (!obs.cleared && Math.abs(obsDz) < 40 && opp.y < 0.2 && laneMatch) {
          opp.speed *= 0.6;
          opp.stumbleTimer = 45;
          obs.z -= 100;
          if (Math.abs(distToPlayer) < 800) {
            SFXManager.playBleat(opp.size);
          }
        }
      });

      if (opp.isJumping) {
        opp.y += (opp.vy ?? 0) * dtSec;
        opp.vy = (opp.vy ?? 0) - biometricKin.gravityUnitsPerSec2 * dtSec;
        if (opp.y <= 0) {
          opp.y = 0;
          opp.vy = 0;
          opp.isJumping = false;
        }
      }

      if (rustStabilizerRef.current) {
        rustStabilizerRef.current.stabilizeOpponent(opp, Math.max(4, maxSpeed * 1.6));
      }
    });

    if (canvasRef.current) {
      renderFrame(
        canvasRef.current,
        p,
        levelRef.current,
        obstaclesRef.current,
        frameRef.current,
        opponentsRef.current,
        treatsRef.current,
        renderOpts
      );
    }
  };

  useEffect(() => {
    const loop = () => {
      if (updateRef.current) updateRef.current();
      requestRef.current = requestAnimationFrame(loop);
    };
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      cancelSpeech();
      BGMManager.stop();
      clearIntroTimers();
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      if (farmAmbienceRef.current) {
        try {
          const { gain, source } = farmAmbienceRef.current;
          gain.gain.setValueAtTime(0, gain.context.currentTime);
          source.stop();
          source.disconnect();
          gain.disconnect();
        } catch {}
        farmAmbienceRef.current = null;
      }
      if (scoreRef.current > 0n) {
        IndexedDBStore.logSession({
          timestamp: new Date().toISOString(),
          totalScore: Number(scoreRef.current),
          levelReached: levelRef.current,
          rider: selectedRider ? selectedRider.name : 'Rider',
          goat: goatId
        }).catch(err => console.error('IndexedDB session save failed:', err));
      }
    };
  }, []);

  return {
    gameState: player,
    score,
    level,
    topScore,
    status,
    isPaused,
    countdownText,
    controls: keys.current
  };
}

function getEnvironment(level: number, hasApiKey?: boolean): GameEnvironment {
  const envs: GameEnvironment[] = [
    'farm', 'jungle', 'desert', 'city', 'mountain', 'cave',
    'europe', 'china', 'vietnam', 'thailand', 'philippines',
    'australia', 'new_zealand', 'argentina', 'montana',
    'nebula_plains', 'crystal_canyon', 'lava_lake', 'steam_station', 'ghost_grove',
    'pixel_peaks', 'cyber_city', 'glitch_glade', 'ice_glacier', 'dungeon'
  ];
  if (hasApiKey && level > 25) {
    const premiumEnvs: GameEnvironment[] = [
      'nebula_plains', 'cyber_city', 'glitch_glade', 'lava_lake',
      'steam_station', 'crystal_canyon', 'ice_glacier', 'dungeon'
    ];
    return premiumEnvs[(level - 26) % premiumEnvs.length];
  }
  return envs[(level - 1) % envs.length];
}
