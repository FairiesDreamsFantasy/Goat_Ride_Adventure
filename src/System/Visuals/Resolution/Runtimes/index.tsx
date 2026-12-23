export * from './C';
export * from './Cpp';
export * from './CSharp';
export * from './Rust';
export * from './Go';
export * from './R';
export * from './WebAssembly';

import { CResolutionSurfaceArena } from './C';
import { CppResolutionCache } from './Cpp';
import { CSharpSurfacePoolGuard } from './CSharp';
import { RustResolutionValidator } from './Rust';
import { GoResizeScheduler } from './Go';
import { RResolutionTelemetry } from './R';
import { ResolutionWasmKernel } from './WebAssembly';

export interface StabilizedResolutionSurface {
  cssWidth: number;
  cssHeight: number;
  dpr: number;
  targetWidth: number;
  targetHeight: number;
  alignedStrideBytes: number;
  wasmActive: boolean;
}

export class ResolutionRuntimePipeline {
  private readonly cArena = new CResolutionSurfaceArena();
  private readonly cppCache = new CppResolutionCache();
  private readonly csPoolGuard = new CSharpSurfacePoolGuard(24);
  private readonly rustValidator = new RustResolutionValidator();
  private readonly goScheduler = new GoResizeScheduler();
  private readonly rTelemetry = new RResolutionTelemetry();
  private readonly wasmKernel = new ResolutionWasmKernel();

  public notifyResize(width: number, height: number, dpr: number): void {
    this.goScheduler.publishResize({
      width,
      height,
      dpr,
      timestampMs: typeof performance !== 'undefined' ? performance.now() : Date.now()
    });
  }

  public resolveSurface(cssWidth: number, cssHeight: number, rawDpr: number): StabilizedResolutionSurface {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.goScheduler.consumeLatest(8);

    const wasmDpr = this.wasmKernel.clampDpr(rawDpr, 1, 2);
    const adaptiveDpr = Math.max(1, wasmDpr * this.rTelemetry.getRecommendedResolutionScale());
    const cppLayout = this.cppCache.stabilizeLayout(cssWidth, cssHeight, adaptiveDpr);
    const rustRes = this.rustValidator.validate(cppLayout.cssWidth, cppLayout.cssHeight, cppLayout.dpr);

    const safeW = rustRes.ok ? rustRes.value.width : cppLayout.cssWidth;
    const safeH = rustRes.ok ? rustRes.value.height : cppLayout.cssHeight;
    const safeDpr = rustRes.ok ? rustRes.value.dpr : cppLayout.dpr;

    const scaledW = this.wasmKernel.scalePixelDimension(safeW, safeDpr);
    const scaledH = this.wasmKernel.scalePixelDimension(safeH, safeDpr);
    const budgeted = this.csPoolGuard.enforceBudget(scaledW / safeDpr, scaledH / safeDpr, safeDpr, now);
    const aligned = this.cArena.alignSurface(budgeted.targetWidth, budgeted.targetHeight, 2);

    return {
      cssWidth: safeW,
      cssHeight: safeH,
      dpr: budgeted.effectiveDpr,
      targetWidth: budgeted.targetWidth,
      targetHeight: budgeted.targetHeight,
      alignedStrideBytes: aligned.strideBytes,
      wasmActive: this.wasmKernel.isActive()
    };
  }

  public recordFrameTiming(frameMs: number): void {
    this.rTelemetry.recordFrameDuration(frameMs);
  }
}

export const sharedResolutionRuntimePipeline = new ResolutionRuntimePipeline();
