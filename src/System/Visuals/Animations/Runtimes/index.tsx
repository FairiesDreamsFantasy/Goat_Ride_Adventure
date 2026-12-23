export * from './C';
export * from './Cpp';
export * from './CSharp';
export * from './Rust';
export * from './Go';
export * from './R';
export * from './WebAssembly';

import { CAnimationPoseArena } from './C';
import { CppPoseSmoother } from './Cpp';
import { CSharpPoseFramePool, VisualPoseFrame } from './CSharp';
import { RustBiomechPoseVerifier } from './Rust';
import { GoRenderPassScheduler } from './Go';
import { RAnimationHarmonicAnalyzer } from './R';
import { AnimationWasmKernel } from './WebAssembly';

export class AnimationRuntimePipeline {
  private readonly cArena = new CAnimationPoseArena(16);
  private readonly cppSmoother = new CppPoseSmoother(0.75, 24);
  private readonly csPool = new CSharpPoseFramePool();
  private readonly rustVerifier = new RustBiomechPoseVerifier();
  private readonly goScheduler = new GoRenderPassScheduler();
  private readonly rAnalyzer = new RAnimationHarmonicAnalyzer();
  private readonly wasmKernel = new AnimationWasmKernel();

  public stabilizePlayerPose(
    rawHeadBob: number,
    rawBodySway: number,
    rawLegSwing: number,
    rawLeanRad: number,
    frameCount: number
  ): VisualPoseFrame & { smoothnessIndex: number; wasmActive: boolean } {
    const wasmBob = this.wasmKernel.clampPose(rawHeadBob, -48, 48);
    const wasmSway = this.wasmKernel.clampPose(rawBodySway, -48, 48);
    const wasmSwing = this.wasmKernel.clampPose(rawLegSwing, -1.5, 1.5);
    const wasmLean = this.wasmKernel.clampPose(rawLeanRad, -0.65, 0.65);

    const smoothed = this.cppSmoother.smooth(wasmBob, wasmSway, wasmSwing);
    const checked = this.rustVerifier.verify(smoothed.headBob, smoothed.bodySway, smoothed.legSwing, wasmLean);
    const pose = checked.ok
      ? checked.value
      : { headBob: wasmBob, bodySway: wasmSway, legSwing: wasmSwing, leanRad: wasmLean };

    const digest = this.cArena.writePose(0, pose.headBob, pose.bodySway, pose.legSwing, pose.leanRad);
    this.goScheduler.schedulePass('player_goat', frameCount, pose.headBob);
    if (frameCount % 8 === 0) {
      this.goScheduler.flushPasses();
    }
    const smoothnessIndex = this.rAnalyzer.sampleBob(pose.headBob);
    const pooled = this.csPool.rentPose(pose.headBob, pose.bodySway, pose.legSwing, pose.leanRad, digest);

    return {
      ...pooled,
      smoothnessIndex,
      wasmActive: this.wasmKernel.isActive()
    };
  }

  public isWasmActive(): boolean {
    return this.wasmKernel.isActive();
  }
}

export const sharedAnimationRuntimePipeline = new AnimationRuntimePipeline();
