/**
 * System Engine — Go / General Module
 * Implements Go-modeled concurrency and error-recovery primitives:
 * - Bounded FIFO GoChannel<T> with send/recv/trySend/tryRecv/close/drain semantics
 * - GoWaitGroup synchronization counter
 * - GoContext structured cancellation & deadline propagation
 * - goDeferRecover<T> panic/recover guard wrapper
 * - GoSelect non-blocking multi-channel multiplexer
 * - GoEnginePipeline deterministic concurrent-stage coordinator
 */

export interface GoChannelSendResult {
  sent: boolean;
  closed: boolean;
  droppedOldest: boolean;
}

export interface GoChannelRecvResult<T> {
  ok: boolean;
  closed: boolean;
  value?: T;
}

export interface GoRecoverResult<T> {
  value: T;
  recovered: boolean;
  panicError: string | null;
}

export class GoChannel<T> {
  private readonly buffer: T[] = [];
  private readonly capacity: number;
  private closed: boolean = false;
  private readonly dropOldestOnFull: boolean;
  private sentCount: number = 0;
  private receivedCount: number = 0;

  constructor(capacity: number = 16, dropOldestOnFull: boolean = true) {
    this.capacity = Math.max(1, Math.floor(capacity));
    this.dropOldestOnFull = dropOldestOnFull;
  }

  public trySend(value: T): GoChannelSendResult {
    if (this.closed) {
      return { sent: false, closed: true, droppedOldest: false };
    }
    let droppedOldest = false;
    if (this.buffer.length >= this.capacity) {
      if (!this.dropOldestOnFull) {
        return { sent: false, closed: false, droppedOldest: false };
      }
      this.buffer.shift();
      droppedOldest = true;
    }
    this.buffer.push(value);
    this.sentCount++;
    return { sent: true, closed: false, droppedOldest };
  }

  public tryRecv(): GoChannelRecvResult<T> {
    if (this.buffer.length > 0) {
      const value = this.buffer.shift() as T;
      this.receivedCount++;
      return { ok: true, closed: this.closed && this.buffer.length === 0, value };
    }
    return { ok: false, closed: this.closed };
  }

  public drain(maxItems: number = this.capacity): T[] {
    const out: T[] = [];
    const limit = Math.max(0, Math.floor(maxItems));
    while (out.length < limit && this.buffer.length > 0) {
      out.push(this.buffer.shift() as T);
      this.receivedCount++;
    }
    return out;
  }

  public close(): void {
    this.closed = true;
  }

  public isClosed(): boolean {
    return this.closed;
  }

  public len(): number {
    return this.buffer.length;
  }

  public cap(): number {
    return this.capacity;
  }

  public getStats(): { sentCount: number; receivedCount: number; buffered: number; closed: boolean } {
    return {
      sentCount: this.sentCount,
      receivedCount: this.receivedCount,
      buffered: this.buffer.length,
      closed: this.closed
    };
  }
}

export class GoWaitGroup {
  private counter: number = 0;
  private waiters: Array<() => void> = [];

  public add(delta: number = 1): void {
    const next = this.counter + Math.trunc(delta);
    if (next < 0) {
      this.counter = 0;
      throw new RangeError('sync: negative WaitGroup counter');
    }
    this.counter = next;
    if (this.counter === 0 && this.waiters.length > 0) {
      const pending = this.waiters.splice(0, this.waiters.length);
      pending.forEach(resolve => resolve());
    }
  }

  public done(): void {
    this.add(-1);
  }

  public pending(): number {
    return this.counter;
  }

  public waitAsync(): Promise<void> {
    if (this.counter === 0) return Promise.resolve();
    return new Promise(resolve => {
      this.waiters.push(resolve);
    });
  }
}

export class GoContext {
  private cancelled: boolean = false;
  private reason: string | null = null;
  private readonly deadlineMs: number | null;
  private readonly children: Set<GoContext> = new Set();

  private constructor(deadlineMs: number | null = null) {
    this.deadlineMs = deadlineMs;
  }

  public static background(): GoContext {
    return new GoContext(null);
  }

  public static withCancel(parent?: GoContext): { ctx: GoContext; cancel: (reason?: string) => void } {
    const child = new GoContext(parent?.deadlineMs ?? null);
    if (parent) {
      if (parent.isCancelled()) {
        child.cancel(parent.err() || 'context canceled');
      } else {
        parent.children.add(child);
      }
    }
    return {
      ctx: child,
      cancel: (reason?: string) => child.cancel(reason || 'context canceled')
    };
  }

  public static withTimeout(timeoutMs: number, parent?: GoContext): { ctx: GoContext; cancel: (reason?: string) => void } {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const safeTimeout = Math.max(0, Number.isFinite(timeoutMs) ? timeoutMs : 0);
    const parentDeadline = parent?.deadlineMs ?? Infinity;
    const deadline = Math.min(parentDeadline, now + safeTimeout);
    const child = new GoContext(deadline);
    if (parent) {
      if (parent.isCancelled()) {
        child.cancel(parent.err() || 'context canceled');
      } else {
        parent.children.add(child);
      }
    }
    return {
      ctx: child,
      cancel: (reason?: string) => child.cancel(reason || 'context canceled')
    };
  }

  public cancel(reason: string = 'context canceled'): void {
    if (this.cancelled) return;
    this.cancelled = true;
    this.reason = reason;
    this.children.forEach(c => c.cancel(reason));
    this.children.clear();
  }

  public isCancelled(): boolean {
    if (this.cancelled) return true;
    if (this.deadlineMs !== null) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now >= this.deadlineMs) {
        this.cancel('context deadline exceeded');
        return true;
      }
    }
    return false;
  }

  public err(): string | null {
    this.isCancelled();
    return this.reason;
  }
}

export function goDeferRecover<T>(fn: () => T, fallback: T, onDefer?: () => void): GoRecoverResult<T> {
  try {
    const value = fn();
    return { value, recovered: false, panicError: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { value: fallback, recovered: true, panicError: message };
  } finally {
    if (onDefer) {
      try {
        onDefer();
      } catch {
        // Defer cleanup must remain panic-safe
      }
    }
  }
}

export function goSelectFirst<T>(channels: GoChannel<T>[]): { index: number; value: T } | null {
  for (let i = 0; i < channels.length; i++) {
    const res = channels[i].tryRecv();
    if (res.ok && res.value !== undefined) {
      return { index: i, value: res.value };
    }
  }
  return null;
}

export interface GoPipelineStageInput {
  frameIndex: number;
  x: number;
  y: number;
  z: number;
  speed: number;
  dtSec: number;
}

export interface GoPipelineStageOutput {
  frameIndex: number;
  accepted: boolean;
  recoveredPanicCount: number;
  queuedTelemetryCount: number;
  sanitizedSpeed: number;
  estimatedStepTimeMs: number;
}

export class GoEnginePipeline {
  private readonly frameChannel: GoChannel<GoPipelineStageInput>;
  private readonly telemetryChannel: GoChannel<GoPipelineStageOutput>;
  private recoveredPanics: number = 0;

  constructor(queueCapacity: number = 32) {
    this.frameChannel = new GoChannel<GoPipelineStageInput>(queueCapacity, true);
    this.telemetryChannel = new GoChannel<GoPipelineStageOutput>(queueCapacity, true);
  }

  public dispatchFrame(input: GoPipelineStageInput): GoPipelineStageOutput {
    const { ctx, cancel } = GoContext.withTimeout(16.67);
    const wg = new GoWaitGroup();
    wg.add(1);

    const outcome = goDeferRecover<GoPipelineStageOutput>(
      () => {
        this.frameChannel.trySend(input);
        const dequeued = this.frameChannel.tryRecv();
        const item = dequeued.ok && dequeued.value ? dequeued.value : input;
        const cleanSpeed = Number.isFinite(item.speed) ? Math.max(0, item.speed) : 0;
        const cleanDt = Number.isFinite(item.dtSec) ? Math.max(0.001, Math.min(0.1, item.dtSec)) : 1 / 60;
        const out: GoPipelineStageOutput = {
          frameIndex: item.frameIndex,
          accepted: !ctx.isCancelled(),
          recoveredPanicCount: this.recoveredPanics,
          queuedTelemetryCount: this.telemetryChannel.len(),
          sanitizedSpeed: cleanSpeed,
          estimatedStepTimeMs: cleanDt * 1000
        };
        this.telemetryChannel.trySend(out);
        return out;
      },
      {
        frameIndex: input.frameIndex,
        accepted: false,
        recoveredPanicCount: ++this.recoveredPanics,
        queuedTelemetryCount: this.telemetryChannel.len(),
        sanitizedSpeed: 0,
        estimatedStepTimeMs: 16.67
      },
      () => {
        wg.done();
        cancel();
      }
    );

    if (outcome.recovered) {
      this.recoveredPanics++;
    }
    return outcome.value;
  }

  public drainTelemetry(): GoPipelineStageOutput[] {
    return this.telemetryChannel.drain();
  }
}

export const ENGINE_GO_GENERAL_DATA = {
  GoChannel,
  GoWaitGroup,
  GoContext,
  GoEnginePipeline,
  goDeferRecover,
  goSelectFirst
};
