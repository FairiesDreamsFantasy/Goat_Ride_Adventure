export * from './C';
export * from './Cpp';
export * from './CSharp';
export * from './Rust';
export * from './Go';
export * from './R';
export * from './WebAssembly';

import { CSoundDspArena } from './C';
import { CppVoiceRingScheduler } from './Cpp';
import { CSharpAudioVoicePool, CSharpVoiceDescriptor } from './CSharp';
import { RustAudioSafetyValidator, RustCheckedAudioParams } from './Rust';
import { GoAudioDispatchPipeline } from './Go';
import { RAcousticFieldModeler } from './R';
import { AudioDspWasmKernel } from './WebAssembly';

export class SoundRuntimePipeline {
  private readonly cArena = new CSoundDspArena(2048);
  private readonly cppScheduler = new CppVoiceRingScheduler(48);
  private readonly csVoicePool = new CSharpAudioVoicePool(36);
  private readonly rustValidator = new RustAudioSafetyValidator();
  private readonly goDispatcher = new GoAudioDispatchPipeline(64);
  private readonly rAcousticModel = new RAcousticFieldModeler();
  private readonly wasmKernel = new AudioDspWasmKernel();

  public prepareVoice(
    kind: CSharpVoiceDescriptor['kind'],
    frequencyHz: number,
    gain: number,
    pan: number,
    durationSec: number,
    ctxTimeSec: number,
    sampleRate: number = 44100
  ): { allowed: boolean; params: RustCheckedAudioParams; wasmActive: boolean } {
    const nyquistSafe = this.cArena.clampNyquistFrequency(frequencyHz, sampleRate);
    const wasmFreq = this.wasmKernel.clampFrequency(nyquistSafe, sampleRate * 0.48);
    const wasmPan = this.wasmKernel.clampPan(pan);

    const validated = this.rustValidator.validateVoiceParams(wasmFreq, gain, wasmPan, durationSec, sampleRate);
    const cleanParams: RustCheckedAudioParams = validated.ok
      ? validated.value
      : { frequencyHz: wasmFreq, gain: Math.max(0.0001, Math.min(1, gain)), pan: wasmPan, durationSec: Math.max(0.01, durationSec) };

    const slot = this.csVoicePool.tryAllocateVoice(kind, cleanParams.frequencyHz, cleanParams.pan, cleanParams.gain);
    if (slot.allowed) {
      this.cppScheduler.registerVoice(kind, ctxTimeSec, cleanParams.gain);
      this.goDispatcher.dispatch('sfx', `${kind}:${Math.round(cleanParams.frequencyHz)}Hz`);
    }

    return {
      allowed: slot.allowed,
      params: cleanParams,
      wasmActive: this.wasmKernel.isActive()
    };
  }

  public releaseVoice(): void {
    this.csVoicePool.releaseVoice();
  }

  public clampPan(pan: number): number {
    return this.wasmKernel.clampPan(pan);
  }

  public clampNoiseOffset(offsetSec: number, durationSec: number): number {
    return this.rustValidator.clampNoiseOffset(offsetSec, durationSec);
  }

  public smoothEnvironmentAcoustics(rt60Sec: number, hardness: number, porosity: number) {
    return this.rAcousticModel.smoothAcousticProfile(rt60Sec, hardness, porosity);
  }

  public processDspBuffer(buffer: Float32Array, drive: number = 1.0) {
    return this.cArena.processPcmLimiter(buffer, drive);
  }

  public runSafeAudio<T>(fn: () => T, fallback: T): T {
    return this.goDispatcher.runSafeAudio(fn, fallback);
  }

  public dispatchTtsEvent(action: string): boolean {
    return this.goDispatcher.dispatch('tts', action);
  }

  public dispatchBgmEvent(action: string): boolean {
    return this.goDispatcher.dispatch('bgm', action);
  }

  public isWasmActive(): boolean {
    return this.wasmKernel.isActive();
  }
}

export const sharedSoundRuntimePipeline = new SoundRuntimePipeline();
