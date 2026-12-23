export * from './C';
export * from './Cpp';
export * from './CSharp';
export * from './Rust';
export * from './Go';
export * from './R';
export * from './WebAssembly';

import { CAiFeatureArena } from './C';
import { CppAiTelemetryWindow } from './Cpp';
import { CSharpAiDecisionPool, CSharpAiDecisionSnapshot } from './CSharp';
import { RustAiThreatAssessor } from './Rust';
import { GoAiCoordinator } from './Go';
import { RAiBehaviorClassifier } from './R';
import { AiPredictionWasmKernel } from './WebAssembly';

export class AiRuntimePipeline {
  private readonly cArena = new CAiFeatureArena();
  private readonly cppWindow = new CppAiTelemetryWindow(200);
  private readonly csPool = new CSharpAiDecisionPool();
  private readonly rustAssessor = new RustAiThreatAssessor();
  private readonly goCoordinator = new GoAiCoordinator(64);
  private readonly rClassifier = new RAiBehaviorClassifier();
  private readonly wasmKernel = new AiPredictionWasmKernel();

  public recordLane(lane: number): void {
    this.cArena.recordLaneVisit(lane);
    this.goCoordinator.enqueue('lane', lane);
  }

  public recordSpeed(speed: number): void {
    this.cppWindow.pushSpeed(speed);
    this.goCoordinator.enqueue('speed', speed);
  }

  public recordJump(reactionDistance: number): void {
    this.cppWindow.pushReactionDistance(reactionDistance);
    this.goCoordinator.enqueue('jump', reactionDistance);
  }

  public evaluateThreat(dz: number, speed: number, sameLane: boolean): number {
    const rustEval = this.rustAssessor.assess(dz, speed, sameLane);
    const wasmScore = this.wasmKernel.computeThreat(dz, speed, sameLane ? 1.0 : 0.25);
    return rustEval.ok ? (rustEval.value.urgencyScore + wasmScore) * 0.5 : wasmScore;
  }

  public evaluateModel(totalJumps: number, totalCrashes: number): CSharpAiDecisionSnapshot & { wasmActive: boolean; checksum: number } {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.goCoordinator.flushBatch();

    const preferredLane = this.cArena.getPreferredLane();
    const rModel = this.rClassifier.analyze(this.cppWindow.getDistances(), this.cppWindow.getSpeeds());

    const jumps = Math.max(1, totalJumps);
    const crashRatio = totalCrashes / jumps;
    const cooperationFactor = this.wasmKernel.clampScalar(1.0 - crashRatio, 0.1, 1.0);
    const cleanReaction = this.wasmKernel.clampScalar(rModel.smoothedReactionDistance, 80, 950);

    const pooled = this.csPool.allocateModel(
      preferredLane,
      cleanReaction,
      rModel.classifiedStyle,
      cooperationFactor,
      now
    );

    return {
      ...pooled,
      wasmActive: this.wasmKernel.isActive(),
      checksum: this.cArena.computeModelChecksum()
    };
  }

  public isWasmActive(): boolean {
    return this.wasmKernel.isActive();
  }
}

export const sharedAiRuntimePipeline = new AiRuntimePipeline();
