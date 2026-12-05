/**
 * System Engine — Assembly / General Orchestrator
 * Coordinates C (Memory Arena & FNV-1a), C++ (Ring Buffer & Delta Filter),
 * C# (Object Pool, Watchdog & Managed Sanitizer), and WebAssembly binary kernels
 * into a unified per-frame stability pipeline.
 */

import { CMemoryArena, clampFixedTimestepC } from '../C/General';
import { clampLaneVelocityCpp, CppTimeStepFilter, executeWithStabilityGuard } from '../C/C_Plus_Plus/General';
import { CSharpManagedStateSanitizer, CSharpObjectPool, CSharpWatchdogTimer } from '../C/C_Sharp/General';
import { WebAssemblyStabilizerKernel } from '../Web_Assembly/General';

export interface AssemblyFrameInput {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  targetSpeed: number;
  rotation: number;
  distance: number;
  maxSpeedCap: number;
  gaitIntervalMs: number;
  strideFrequencyHz?: number;
  dtSec?: number;
  timestampMs: number;
}

export interface AssemblyStabilizedFrame {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  targetSpeed: number;
  rotation: number;
  distance: number;
  smoothedDeltaMs: number;
  subSteps: number;
  gaitPhase: number;
  laneIndex: number;
  arenaChecksum: number;
  repairedFields: number;
  wasmActive: boolean;
  jitterSpikeDetected: boolean;
  recoveryRecommended: boolean;
}

export class AssemblyRuntimeGovernor {
  private readonly arena: CMemoryArena;
  private readonly arenaStateOffset: number;
  private readonly timeStepFilter: CppTimeStepFilter;
  private readonly watchdog: CSharpWatchdogTimer;
  private readonly wasmKernel: WebAssemblyStabilizerKernel;
  private readonly framePool: CSharpObjectPool<AssemblyStabilizedFrame>;
  private gaitPhase: number = 0;
  private accumulatorMs: number = 0;

  constructor() {
    this.arena = new CMemoryArena(4096);
    this.arenaStateOffset = this.arena.callocAligned(12, 8);
    this.timeStepFilter = new CppTimeStepFilter(32, 0.25, 1000 / 60);
    this.watchdog = new CSharpWatchdogTimer(33.34, 5);
    this.wasmKernel = new WebAssemblyStabilizerKernel();
    this.framePool = new CSharpObjectPool<AssemblyStabilizedFrame>(
      () => ({
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        speed: 0,
        targetSpeed: 0,
        rotation: 0,
        distance: 0,
        smoothedDeltaMs: 16.67,
        subSteps: 1,
        gaitPhase: 0,
        laneIndex: 0,
        arenaChecksum: 0,
        repairedFields: 0,
        wasmActive: false,
        jitterSpikeDetected: false,
        recoveryRecommended: false
      }),
      (record) => {
        record.x = 0;
        record.y = 0;
        record.z = 0;
        record.repairedFields = 0;
      },
      8,
      64
    );
  }

  public stabilizeSimulationFrame(input: AssemblyFrameInput): AssemblyStabilizedFrame {
    const watchStatus = this.watchdog.sampleTick(input.timestampMs);
    const fixedStep = clampFixedTimestepC(watchStatus.elapsedMs, this.accumulatorMs, 1000 / 60, 50, 4);
    this.accumulatorMs = fixedStep.accumulatorRemainderMs;
    const filteredDelta = this.timeStepFilter.pushFrameDelta(fixedStep.clampedDeltaMs);

    const guardState = {
      x: input.x,
      y: input.y,
      z: input.z,
      vx: input.vx,
      vy: input.vy,
      vz: input.vz,
      speed: input.speed,
      targetSpeed: input.targetSpeed,
      rotation: input.rotation,
      distance: input.distance
    };

    const managed = CSharpManagedStateSanitizer.sanitize({
      ...guardState,
      maxSpeedCap: input.maxSpeedCap
    });

    executeWithStabilityGuard(
      guardState,
      (mutable) => {
        const cppClamped = clampLaneVelocityCpp(
          managed.x,
          managed.vx,
          managed.rotation,
          managed.speed,
          420
        );
        mutable.x = this.wasmKernel.clampScalarF64(cppClamped.x, -420, 420);
        mutable.vx = cppClamped.vx;
        mutable.rotation = this.wasmKernel.clampScalarF64(cppClamped.rotation, -0.35, 0.35);
        mutable.y = this.wasmKernel.clampScalarF64(managed.y, 0, 200);
        mutable.z = managed.z;
        mutable.vy = this.wasmKernel.clampScalarF64(managed.vy, -80, 80);
        mutable.vz = managed.vz;
        mutable.speed = this.wasmKernel.clampScalarF64(managed.speed, 0, input.maxSpeedCap * 1.25);
        mutable.targetSpeed = this.wasmKernel.clampScalarF64(managed.targetSpeed, 0, input.maxSpeedCap * 1.25);
        mutable.distance = managed.distance;
      },
      (candidate) => Number.isFinite(candidate.x) && Number.isFinite(candidate.speed) && Number.isFinite(candidate.y)
    );

    if (typeof input.strideFrequencyHz === 'number' && typeof input.dtSec === 'number') {
      this.gaitPhase = this.wasmKernel.advanceBiometricGaitPhase(
        this.gaitPhase,
        input.strideFrequencyHz,
        input.dtSec
      );
    } else {
      this.gaitPhase = this.wasmKernel.advanceGaitPhase(
        this.gaitPhase,
        guardState.speed,
        input.gaitIntervalMs
      );
    }
    const laneIndex = this.wasmKernel.clampLaneIndex(Math.round(guardState.x / 100));

    this.arena.writeF64(this.arenaStateOffset, 0, guardState.x);
    this.arena.writeF64(this.arenaStateOffset, 1, guardState.y);
    this.arena.writeF64(this.arenaStateOffset, 2, guardState.z);
    this.arena.writeF64(this.arenaStateOffset, 3, guardState.speed);
    this.arena.writeF64(this.arenaStateOffset, 4, guardState.rotation);
    this.arena.writeF64(this.arenaStateOffset, 5, guardState.distance);
    this.arena.writeF64(this.arenaStateOffset, 6, this.gaitPhase);
    this.arena.writeF64(this.arenaStateOffset, 7, filteredDelta.smoothedMs);
    const arenaChecksum = this.arena.computeArenaChecksum(this.arenaStateOffset + 64);

    const out = this.framePool.acquire();
    out.x = guardState.x;
    out.y = guardState.y;
    out.z = guardState.z;
    out.vx = guardState.vx;
    out.vy = guardState.vy;
    out.vz = guardState.vz;
    out.speed = guardState.speed;
    out.targetSpeed = guardState.targetSpeed;
    out.rotation = guardState.rotation;
    out.distance = guardState.distance;
    out.smoothedDeltaMs = filteredDelta.smoothedMs;
    out.subSteps = fixedStep.subSteps;
    out.gaitPhase = this.gaitPhase;
    out.laneIndex = laneIndex;
    out.arenaChecksum = arenaChecksum;
    out.repairedFields = managed.repairedFields;
    out.wasmActive = this.wasmKernel.isNativeWasmActive();
    out.jitterSpikeDetected = filteredDelta.jitterSpikeDetected;
    out.recoveryRecommended = watchStatus.recoveryRecommended;

    const snapshot: AssemblyStabilizedFrame = { ...out };
    this.framePool.release(out);
    return snapshot;
  }

  public isWasmActive(): boolean {
    return this.wasmKernel.isNativeWasmActive();
  }
}
