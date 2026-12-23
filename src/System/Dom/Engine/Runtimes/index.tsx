export * from './C';
export * from './Cpp';
export * from './CSharp';
export * from './Rust';
export * from './Go';
export * from './R';
export * from './WebAssembly';

import { CDomViewportArena } from './C';
import { CppFocusRingHistory, CppDomFocusEntry } from './Cpp';
import { CSharpDomEventPool } from './CSharp';
import { RustDomScrollLockVerifier } from './Rust';
import { GoDomEventCoordinator } from './Go';
import { RViewportClassifier } from './R';
import { DomBoundsWasmKernel } from './WebAssembly';

export class DomRuntimePipeline {
  private readonly cArena = new CDomViewportArena();
  private readonly cppFocusRing = new CppFocusRingHistory(24);
  private readonly csEventPool = new CSharpDomEventPool();
  private readonly rustScrollLock = new RustDomScrollLockVerifier();
  private readonly goCoordinator = new GoDomEventCoordinator();
  private readonly rClassifier = new RViewportClassifier();
  private readonly wasmKernel = new DomBoundsWasmKernel();

  public recordFocus(entry: CppDomFocusEntry): void {
    this.cppFocusRing.push(entry);
    this.goCoordinator.sendAction('focus_stage', entry.elementId || 'stage');
  }

  public getFocusHistory(): CppDomFocusEntry[] {
    return this.cppFocusRing.list();
  }

  public acquireScrollLock(id: string, currentOverflow: string | null) {
    return this.rustScrollLock.acquireLock(id, currentOverflow);
  }

  public releaseScrollLock(id: string) {
    return this.rustScrollLock.releaseLock(id);
  }

  public evaluateViewport(rawWidth: number, rawHeight: number, rawDpr: number) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.goCoordinator.drainActions();

    const w = this.wasmKernel.clampCoord(rawWidth, 240, 16384);
    const h = this.wasmKernel.clampCoord(rawHeight, 240, 16384);
    const dpr = this.wasmKernel.clampCoord(rawDpr, 1, 2);
    const aspect = this.wasmKernel.computeAspect(w, h);

    const pooled = this.csEventPool.buildPlan(w, h, dpr, now);
    const rClass = this.rClassifier.sampleViewport(w, h);
    const checksum = this.cArena.storeViewport(w, h, dpr, pooled.isPortrait, 0);

    return {
      width: pooled.width,
      height: pooled.height,
      dpr: pooled.dpr,
      aspectRatio: aspect,
      isPortrait: pooled.isPortrait,
      isCompactLandscape: pooled.isCompactLandscape,
      deviceClass: rClass.deviceClass,
      medianAspect: rClass.medianAspect,
      checksum,
      wasmActive: this.wasmKernel.isActive()
    };
  }

  public isWasmActive(): boolean {
    return this.wasmKernel.isActive();
  }
}

export const sharedDomRuntimePipeline = new DomRuntimePipeline();
