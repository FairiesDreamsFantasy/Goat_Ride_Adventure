import { PolySynth } from '../Synthesizer/PolySynth';
import { AudioParams, GoatCharacteristics, RiderCharacter } from '../../Logic/types';
import {
  getAcousticEnvironment,
  calculateGallopRhythm,
  calculateBiometricGallopRhythm,
  calculateBinauralGains
} from '../../Engine/Science/Acoustics';
import {
  PHYSICAL_CONSTANTS,
  computeGoatBiometricModel,
  computeRiderBiometricModel
} from '../../Engine/Science/Physics/General';
import { sharedSoundRuntimePipeline } from '../DSP/Runtimes';

export class SFXManager {
  private static ctx: AudioContext | null = null;
  private static bgmSynth: PolySynth | null = null;
  private static sfxSynth: PolySynth | null = null;
  private static currentEnv: string = 'farm';
  private static noiseBufferCache: AudioBuffer | null = null;
  private static masterCompressor: DynamicsCompressorNode | null = null;
  private static masterGain: GainNode | null = null;
  private static masterVolume: number = 0.95;
  private static reverbNode: DelayNode | null = null;
  private static reverbGain: GainNode | null = null;
  private static reverbFeedback: GainNode | null = null;

  private static getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBufferCache) {
      const size = ctx.sampleRate * 2.0; // 2 seconds of noise
      const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBufferCache = buffer;
    }
    return this.noiseBufferCache;
  }

  private static getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.masterCompressor = this.ctx.createDynamicsCompressor();
      this.masterCompressor.threshold.setValueAtTime(-20, this.ctx.currentTime);
      this.masterCompressor.knee.setValueAtTime(30, this.ctx.currentTime);
      this.masterCompressor.ratio.setValueAtTime(12, this.ctx.currentTime);
      this.masterCompressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.masterCompressor.release.setValueAtTime(0.25, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);

      this.masterCompressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    this.resumeAudio();
    return this.ctx;
  }

  public static getContext(): AudioContext {
    return this.getCtx();
  }

  public static getMasterOutput(): AudioNode {
    this.getCtx();
    return this.masterCompressor || this.ctx!.destination;
  }

  public static setMasterVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.03);
    }
  }

  public static getMasterVolume(): number {
    return this.masterVolume;
  }

  static resumeAudio() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private static cleanupOnEnd(triggerNode: AudioScheduledSourceNode, nodes: AudioNode[], trackedVoice: boolean = false) {
    triggerNode.onended = () => {
      if (trackedVoice) {
        sharedSoundRuntimePipeline.releaseVoice();
      }
      nodes.forEach(node => {
        try {
          node.disconnect();
        } catch {}
      });
    };
  }

  private static createPannerSafe(ctx: AudioContext, pan: number, time: number): AudioNode | null {
    const clampedPan = sharedSoundRuntimePipeline.clampPan(pan);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clampedPan, time);
      return panner;
    }
    if (typeof ctx.createPanner === 'function') {
      const panner = ctx.createPanner();
      panner.panningModel = 'equalpower';
      panner.setPosition(clampedPan, 0, Math.sqrt(Math.max(0, 1 - clampedPan * clampedPan)));
      return panner;
    }
    return null;
  }

  private static getBGMSynth() {
    if (!this.bgmSynth) this.bgmSynth = new PolySynth(this.getCtx(), 32);
    this.bgmSynth.setDestination(this.reverbNode || this.getMasterOutput());
    return this.bgmSynth;
  }

  private static getSFXSynth() {
    if (!this.sfxSynth) this.sfxSynth = new PolySynth(this.getCtx(), 16);
    this.sfxSynth.setDestination(this.reverbNode || this.getMasterOutput());
    return this.sfxSynth;
  }

  private static resolveAcousticKey(env: string): string {
    if (env === 'cave' || env === 'dungeon' || env === 'crystal_canyon' || env === 'lava_lake' || env === 'steam_station') {
      return 'cave';
    }
    if (env === 'jungle' || env === 'vietnam' || env === 'thailand' || env === 'philippines' || env === 'ghost_grove') {
      return 'forest';
    }
    if (env === 'city' || env === 'cyber_city' || env === 'glitch_glade' || env === 'nebula_plains') {
      return 'city';
    }
    return 'mountain';
  }

  private static resolveSurfaceTraits(env: string): { hardness: number; grainHz: number; porosity: number; openness: number } {
    if (env === 'farm' || env === 'europe' || env === 'australia' || env === 'montana') {
      return { hardness: 0.48, grainHz: 540, porosity: 0.55, openness: 0.92 };
    }
    if (env === 'jungle' || env === 'vietnam' || env === 'thailand' || env === 'philippines' || env === 'ghost_grove') {
      return { hardness: 0.42, grainHz: 780, porosity: 0.72, openness: 0.65 };
    }
    if (env === 'desert' || env === 'argentina') {
      return { hardness: 0.28, grainHz: 320, porosity: 0.85, openness: 0.96 };
    }
    if (env === 'city' || env === 'cyber_city' || env === 'dungeon') {
      return { hardness: 0.92, grainHz: 1250, porosity: 0.14, openness: env === 'dungeon' ? 0.25 : 0.45 };
    }
    if (env === 'mountain' || env === 'pixel_peaks' || env === 'china' || env === 'new_zealand' || env === 'ice_glacier') {
      return { hardness: 0.84, grainHz: 860, porosity: 0.22, openness: 0.85 };
    }
    if (env === 'cave' || env === 'crystal_canyon' || env === 'lava_lake' || env === 'steam_station') {
      return { hardness: 0.80, grainHz: 620, porosity: 0.25, openness: 0.20 };
    }
    if (env === 'nebula_plains' || env === 'glitch_glade') {
      return { hardness: 0.95, grainHz: 1560, porosity: 0.12, openness: 0.55 };
    }
    return { hardness: 0.55, grainHz: 640, porosity: 0.45, openness: 0.85 };
  }

  private static setupReverb(env: string) {
    const ctx = this.getCtx();
    if (!this.reverbNode) {
      this.reverbNode = ctx.createDelay(1.0);
      this.reverbGain = ctx.createGain();
      this.reverbFeedback = ctx.createGain();
      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.getMasterOutput());
      this.reverbGain.gain.setValueAtTime(0, ctx.currentTime);
      this.reverbFeedback.gain.setValueAtTime(0.38, ctx.currentTime);
      this.reverbNode.connect(this.reverbFeedback);
      this.reverbFeedback.connect(this.reverbNode);
    }

    const now = ctx.currentTime;
    const acousticKey = this.resolveAcousticKey(env);
    const acousticCfg = getAcousticEnvironment(acousticKey);
    const surface = this.resolveSurfaceTraits(env);

    // Derive continuous Sabine reverberation amount & early reflection delay from absorption + enclosure openness
    const enclosureFactor = 1.0 - surface.openness * 0.65;
    const rawReverbAmount = Math.max(0.08, Math.min(0.55, (1 - acousticCfg.absorptionCoefficient) * 0.52 * enclosureFactor));
    const rSmoothed = sharedSoundRuntimePipeline.smoothEnvironmentAcoustics(
      acousticCfg.rt60DecaySec,
      surface.hardness,
      surface.porosity
    );
    const reverbAmount = (rawReverbAmount + rSmoothed.recommendedWetGain) * 0.5;
    const delayTime = Math.max(
      0.06,
      Math.min(0.45, (acousticCfg.reflectionDelayMs / 1000) * (0.75 + 0.5 * surface.openness))
    );

    this.reverbGain!.gain.setTargetAtTime(reverbAmount, now, 0.1);
    this.reverbFeedback?.gain.setTargetAtTime(rSmoothed.recommendedFeedback, now, 0.1);
    this.reverbNode!.delayTime.setTargetAtTime(delayTime, now, 0.1);

    if (this.bgmSynth) {
      this.bgmSynth.setDestination(reverbAmount > 0 ? this.reverbNode! : this.getMasterOutput());
    }
    if (this.sfxSynth) {
      this.sfxSynth.setDestination(reverbAmount > 0 ? this.reverbNode! : this.getMasterOutput());
    }
  }

  static playBleat(goatInfo?: string | GoatCharacteristics) {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const masterOut = this.getMasterOutput();

    let specs: AudioParams = {
      baseFreq: 220,
      duration: 0.6,
      fmRate: 15,
      fmDepth: 0.05,
      oscType: 'sawtooth',
      pitchSweepRatio: 0.8
    };

    if (goatInfo && typeof goatInfo === 'object' && goatInfo.audio) {
      specs = { ...specs, ...goatInfo.audio };
    } else if (typeof goatInfo === 'string') {
      if (goatInfo === 'small') specs = { ...specs, baseFreq: 420, duration: 0.35, fmRate: 22, fmDepth: 0.08 };
      else if (goatInfo === 'large') specs = { ...specs, baseFreq: 160, duration: 0.8, fmRate: 12, fmDepth: 0.04 };
      else if (goatInfo === 'largest' || goatInfo === 'giant') specs = { ...specs, baseFreq: 100, duration: 1.1, fmRate: 8, fmDepth: 0.03 };
    }

    const {
      baseFreq, duration, fmRate, fmDepth, oscType,
      filterFreq, filterType, filterQ = 5,
      secondOscType, secondOscFreqRatio = 2.0,
      pitchSweepRatio = 0.8
    } = specs;

    const createVocalCord = (freq: number, volume: number, type: OscillatorType) => {
      const osc = ctx.createOscillator();
      const fm = ctx.createOscillator();
      const fmGain = ctx.createGain();
      const g = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * pitchSweepRatio), now + duration * 0.8);

      fm.type = 'sine';
      fm.frequency.setValueAtTime(fmRate, now);
      fmGain.gain.setValueAtTime(freq * fmDepth, now);

      fm.connect(fmGain);
      fmGain.connect(osc.frequency);

      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(volume, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + duration);

      let filterNode: BiquadFilterNode | null = null;
      if (filterFreq && filterType) {
        filterNode = ctx.createBiquadFilter();
        filterNode.type = filterType;
        filterNode.frequency.setValueAtTime(filterFreq, now);
        filterNode.Q.setValueAtTime(filterQ, now);
        osc.connect(filterNode);
        filterNode.connect(g);
      } else {
        osc.connect(g);
      }

      g.connect(masterOut);
      if (this.reverbNode) g.connect(this.reverbNode);

      const nodesToClean: AudioNode[] = filterNode ? [osc, fm, fmGain, filterNode, g] : [osc, fm, fmGain, g];
      this.cleanupOnEnd(osc, nodesToClean);

      osc.start();
      fm.start();
      osc.stop(now + duration);
      fm.stop(now + duration);
    };

    createVocalCord(baseFreq, 0.55, oscType);
    createVocalCord(baseFreq * 2, 0.28, oscType);
    createVocalCord(baseFreq * 3, 0.14, oscType);

    if (secondOscType) {
      createVocalCord(baseFreq * secondOscFreqRatio, 0.25, secondOscType);
    }
  }

  static setEnvironment(env: string) {
    this.currentEnv = env;
    this.setupReverb(env);
  }

  static playFoul() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(100, now);
    osc.frequency.linearRampToValueAtTime(40, now + 0.2);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.getMasterOutput());
    this.cleanupOnEnd(osc, [osc, gain]);
    osc.start();
    osc.stop(now + 0.2);
  }

  static playJump() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const masterOut = this.getMasterOutput();

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.15);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(100, now);
    osc2.frequency.exponentialRampToValueAtTime(450, now + 0.15);

    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(masterOut);
    if (this.reverbNode) gain.connect(this.reverbNode);
    this.cleanupOnEnd(osc, [osc, osc2, gain]);

    osc.start();
    osc2.start();
    osc.stop(now + 0.25);
    osc2.stop(now + 0.25);
  }

  static playCountdownTick(isGo: boolean = false) {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = isGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 880 : 523.25, now);
    if (isGo) {
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.18);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isGo ? 0.35 : 0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.28 : 0.14));

    osc.connect(gain);
    gain.connect(this.getMasterOutput());
    this.cleanupOnEnd(osc, [osc, gain]);
    osc.start();
    osc.stop(now + (isGo ? 0.3 : 0.16));
  }

  static playObstacleApproach(pan: number, dz: number) {
    const absDz = Math.abs(dz);
    if (absDz > 1000) return;
    const ctx = this.getCtx();
    const now = ctx.currentTime;

    const binaural = calculateBinauralGains(pan);
    const osc = ctx.createOscillator();
    const panner = this.createPannerSafe(ctx, binaural.pan, now);
    const gain = ctx.createGain();

    osc.type = 'sine';
    const freq = Math.max(160, 420 - (absDz * 0.22));
    osc.frequency.setValueAtTime(freq, now);

    const energyNorm = Math.max(binaural.leftGain, binaural.rightGain);
    const vol = Math.max(0.01, Math.min(0.24, 0.2 * (1 - absDz / 1000) * energyNorm));
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    if (panner) {
      osc.connect(panner);
      panner.connect(gain);
      this.cleanupOnEnd(osc, [osc, panner, gain]);
    } else {
      osc.connect(gain);
      this.cleanupOnEnd(osc, [osc, gain]);
    }
    gain.connect(this.getMasterOutput());

    osc.start();
    osc.stop(now + 0.1);
  }

  static playAmbient(freq: number) {
    const synth = this.getBGMSynth();
    synth.playNote(freq, 'sine', 3.0, 0.045);
    if (freq < 150) {
      synth.playNote(freq * 1.5, 'sine', 2.4, 0.02);
      if (freq < 100) {
        synth.playNote(freq * 2.0, 'sine', 2.0, 0.012);
      }
    }
  }

  static playFarmBlendedAmbience() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    noise.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(400, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.015, now + 2);

    noise.connect(lp);
    lp.connect(g);
    g.connect(this.getMasterOutput());

    noise.start();
    return { gain: g, source: noise };
  }

  static playClop(offset: number, pitch: number, impactScale: number = 1.0) {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const t = now + Math.max(0, offset);
    const env = this.currentEnv || 'farm';
    const masterOut = this.getMasterOutput();

    const acousticCfg = getAcousticEnvironment(this.resolveAcousticKey(env));
    const surface = this.resolveSurfaceTraits(env);
    const clampedScale = Math.max(0.35, Math.min(1.45, Number.isFinite(impactScale) ? impactScale : 1.0));

    // Continuous surface impedance & Sabine attenuation synthesis
    const pitchMultiplier = 0.76 + 0.48 * surface.hardness + 0.12 * (1 - acousticCfg.absorptionCoefficient);
    const calibratedPitch = Math.max(18, Math.min(260, pitch * pitchMultiplier));
    const noiseFreq = Math.min(
      ctx.sampleRate * 0.42,
      Math.max(180, surface.grainHz * (1.28 - 0.55 * acousticCfg.highFrequencyDampening) + calibratedPitch)
    );
    const noiseQ = 3.5 + 10.5 * surface.hardness * (1 - surface.porosity * 0.5);
    const decay = Math.max(
      0.045,
      Math.min(0.14, 0.05 + 0.065 * surface.porosity + 0.025 * (1 - acousticCfg.absorptionCoefficient))
    );
    const thumpVol = Math.max(0.2, Math.min(0.95, (0.45 + 0.42 * surface.hardness) * clampedScale));
    const noiseVol = Math.max(0.15, Math.min(0.85, (0.30 + 0.48 * (1 - acousticCfg.highFrequencyDampening * 0.5)) * clampedScale));

    const voicePrep = sharedSoundRuntimePipeline.prepareVoice(
      'gallop',
      calibratedPitch,
      thumpVol,
      0,
      decay,
      t,
      ctx.sampleRate
    );
    if (!voicePrep.allowed) return;

    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(voicePrep.params.frequencyHz, t);
    thump.frequency.exponentialRampToValueAtTime(Math.max(14, voicePrep.params.frequencyHz * 0.22), t + decay);
    thumpGain.gain.setValueAtTime(voicePrep.params.gain, t);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, t + decay);
    thump.connect(thumpGain);
    thumpGain.connect(masterOut);
    if (this.reverbNode) thumpGain.connect(this.reverbNode);

    const noiseBuffer = this.getNoiseBuffer(ctx);
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const noiseDecay = Math.max(0.02, Math.min(0.045, decay * 0.45));
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(noiseFreq, t);
    filter.Q.setValueAtTime(noiseQ, t);
    gain.gain.setValueAtTime(noiseVol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + noiseDecay);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterOut);
    if (this.reverbNode) gain.connect(this.reverbNode);

    this.cleanupOnEnd(thump, [thump, thumpGain], true);
    this.cleanupOnEnd(noise, [noise, filter, gain]);

    const maxNoiseOffset = Math.max(0, noiseBuffer.duration - noiseDecay - 0.05);
    const clampedOffset = sharedSoundRuntimePipeline.clampNoiseOffset(
      Math.min(maxNoiseOffset, Math.random() * 1.5),
      noiseBuffer.duration
    );
    thump.start(t);
    noise.start(t, clampedOffset);
    thump.stop(t + decay);
    noise.stop(t + noiseDecay + 0.01);
  }

  static playComboSound(comboCount: number) {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const masterOut = this.getMasterOutput();

    if (comboCount <= 1) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.15);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(masterOut);
      if (this.reverbNode) gain.connect(this.reverbNode);
      this.cleanupOnEnd(osc, [osc, gain]);
      osc.start();
      osc.stop(now + 0.15);
    } else if (comboCount === 2) {
      [523.25, 659.25].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.07;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.15);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.35, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(gain);
        gain.connect(masterOut);
        if (this.reverbNode) gain.connect(this.reverbNode);
        this.cleanupOnEnd(osc, [osc, gain]);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    } else if (comboCount === 3) {
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.06;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.4, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(masterOut);
        if (this.reverbNode) gain.connect(this.reverbNode);
        this.cleanupOnEnd(osc, [osc, gain]);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } else if (comboCount === 4) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(1760, now + 0.25);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2000, now);
      filter.frequency.exponentialRampToValueAtTime(400, now + 0.25);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterOut);
      if (this.reverbNode) gain.connect(this.reverbNode);
      this.cleanupOnEnd(osc, [osc, filter, gain]);
      osc.start();
      osc.stop(now + 0.25);
    } else {
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const t = now + i * 0.05;
        const panner = this.createPannerSafe(ctx, -0.5 + (i * 0.25), t);
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.45, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        if (panner) {
          osc.connect(panner);
          panner.connect(gain);
          this.cleanupOnEnd(osc, [osc, panner, gain]);
        } else {
          osc.connect(gain);
          this.cleanupOnEnd(osc, [osc, gain]);
        }
        gain.connect(masterOut);
        if (this.reverbNode) gain.connect(this.reverbNode);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  }

  static playGallop(
    speed: number,
    goatOrSizeOrMass?: GoatCharacteristics | string | number,
    rider?: RiderCharacter | null
  ) {
    if (speed < 0.03) return;

    if (goatOrSizeOrMass && typeof goatOrSizeOrMass === 'object') {
      const rhythm = calculateBiometricGallopRhythm(speed, goatOrSizeOrMass, rider);
      if (rhythm.strideFrequencyHz <= 0) return;
      const dualOffsetSec = Math.max(0.042, Math.min(0.42, rhythm.dualThumpOffsetMs / 1000));
      const impactScale = rhythm.impactScale ?? 1.0;
      const leadPitch = Math.max(24, Math.min(180, rhythm.pitchHz));
      const trailPitch = Math.max(24, Math.min(180, rhythm.hoofSecondaryHz ?? leadPitch * 1.11));

      this.playClop(0, leadPitch, impactScale);
      this.playClop(dualOffsetSec, trailPitch, impactScale * 0.92);
      return;
    }

    let massKg = 78;
    if (typeof goatOrSizeOrMass === 'number') {
      massKg = goatOrSizeOrMass;
    } else if (goatOrSizeOrMass === 'small') {
      massKg = 45;
    } else if (goatOrSizeOrMass === 'large') {
      massKg = 140;
    } else if (goatOrSizeOrMass === 'largest' || goatOrSizeOrMass === 'giant') {
      massKg = 480;
    }

    const speedMps = speed * PHYSICAL_CONSTANTS.GAME_SPEED_UNIT_TO_MPS;
    const rhythm = calculateGallopRhythm(speedMps, massKg);
    const dualOffsetSec = Math.max(0.042, Math.min(0.42, rhythm.dualThumpOffsetMs / 1000));
    const basePitch = Math.max(24, Math.min(180, rhythm.pitchHz));

    this.playClop(0, basePitch, rhythm.impactScale ?? 1.0);
    this.playClop(dualOffsetSec, basePitch * 1.11, (rhythm.impactScale ?? 1.0) * 0.92);
  }

  static playLandingClop(
    goat: GoatCharacteristics,
    rider?: RiderCharacter | null,
    impactVyUnitsPerSec: number = 20
  ) {
    const goatBio = computeGoatBiometricModel(goat);
    const riderBio = computeRiderBiometricModel(rider);
    const totalMassKg = goatBio.bodyMassKg + riderBio.massKg;
    const kineticNorm = Math.min(1.4, Math.max(0.55, 0.55 + Math.abs(impactVyUnitsPerSec) / 38.0));
    const basePitch = Math.max(24, Math.min(165, 105 * Math.pow(280 / totalMassKg, 0.28) * 0.94));
    const foreHindOffsetSec = Math.max(0.045, Math.min(0.14, 0.055 + 0.03 * Math.sqrt(goatBio.legLengthMeters)));

    this.playClop(0, basePitch, kineticNorm);
    this.playClop(foreHindOffsetSec, basePitch * 1.08, kineticNorm * 0.88);
  }

  static playLevelUp() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const masterOut = this.getMasterOutput();
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const time = now + (i * 0.1);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      g.gain.setValueAtTime(0, time);
      g.gain.linearRampToValueAtTime(0.75, time + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.4);

      osc.connect(g);
      g.connect(masterOut);
      if (this.reverbNode) g.connect(this.reverbNode);
      this.cleanupOnEnd(osc, [osc, g]);

      osc.start(time);
      osc.stop(time + 0.5);
    });
  }

  static playPoint() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1760, now + 0.1);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(440, now);
    osc2.frequency.exponentialRampToValueAtTime(880, now + 0.1);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.getMasterOutput());
    this.cleanupOnEnd(osc, [osc, osc2, gain]);

    osc.start();
    osc2.start();
    osc.stop(now + 0.2);
    osc2.stop(now + 0.2);
  }
}
