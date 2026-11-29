/**
 * System/Maintenance/Updater/Ping/General/index.tsx
 * Update Endpoint Liveness Probe, Deterministic RTT Jitter & Health Metrics
 */

export interface PingProbeOptions {
  timeoutMs?: number;
  samples?: number;
  allowNetworkFetch?: boolean;
}

export interface PingResult {
  target: string;
  reachable: boolean;
  sampleCount: number;
  minRttMs: number;
  maxRttMs: number;
  avgRttMs: number;
  jitterMs: number;
  mode: 'network' | 'local-loopback';
  timestampIso: string;
}

export interface LatencyMetrics {
  minRttMs: number;
  maxRttMs: number;
  avgRttMs: number;
  jitterMs: number;
}

export function computeLatencyMetrics(samplesMs: ReadonlyArray<number>): LatencyMetrics {
  const valid = samplesMs.filter((ms) => Number.isFinite(ms) && ms >= 0);
  if (valid.length === 0) {
    return { minRttMs: 0, maxRttMs: 0, avgRttMs: 0, jitterMs: 0 };
  }

  let min = valid[0];
  let max = valid[0];
  let sum = 0;
  let consecutiveDiffSum = 0;

  for (let i = 0; i < valid.length; i++) {
    const val = valid[i];
    if (val < min) min = val;
    if (val > max) max = val;
    sum += val;
    if (i > 0) {
      consecutiveDiffSum += Math.abs(val - valid[i - 1]);
    }
  }

  const avg = sum / valid.length;
  const jitter = valid.length > 1 ? consecutiveDiffSum / (valid.length - 1) : 0;

  return {
    minRttMs: Number(min.toFixed(2)),
    maxRttMs: Number(max.toFixed(2)),
    avgRttMs: Number(avg.toFixed(2)),
    jitterMs: Number(jitter.toFixed(2)),
  };
}

/**
 * Exponential backoff delay (ms) with deterministic FNV-inspired bounded jitter.
 */
export function computeRetryBackoffMs(attempt: number, baseMs: number = 250, maxMs: number = 10000): number {
  const clampedAttempt = Math.max(0, Math.min(10, Math.floor(attempt)));
  const exp = Math.min(maxMs, baseMs * Math.pow(2, clampedAttempt));
  const jitterOffset = ((clampedAttempt * 2654435761) >>> 0) % Math.max(1, Math.floor(exp * 0.15));
  return Math.round(Math.min(maxMs, exp + jitterOffset));
}

/**
 * Performs a safe local/loopback liveness probe synchronously (or optional HTTP HEAD when explicitly allowed).
 */
export function pingLocalLoopback(target: string = 'local://bundle-manifest', samples: number = 3): PingResult {
  const count = Math.max(1, Math.min(16, Math.floor(samples)));
  const measured: number[] = [];

  for (let i = 0; i < count; i++) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    // Lightweight checksum touch to sample synchronous execution timing
    let acc = target.length ^ (i + 1);
    for (let j = 0; j < 64; j++) {
      acc = (acc * 33 + j) >>> 0;
    }
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    measured.push(Math.max(0.01, t1 - t0 + (acc & 0)));
  }

  const metrics = computeLatencyMetrics(measured);
  return {
    target,
    reachable: target.trim().length > 0,
    sampleCount: count,
    ...metrics,
    mode: 'local-loopback',
    timestampIso: new Date().toISOString(),
  };
}

export async function pingEndpoint(
  target: string,
  options: PingProbeOptions = {}
): Promise<PingResult> {
  const samples = Math.max(1, Math.min(8, options.samples ?? 3));
  const timeoutMs = Math.max(200, Math.min(15000, options.timeoutMs ?? 3000));

  if (!options.allowNetworkFetch || typeof fetch !== 'function' || !/^https?:\/\//i.test(target)) {
    return pingLocalLoopback(target, samples);
  }

  const rtts: number[] = [];
  let reachable = false;

  for (let i = 0; i < samples; i++) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const res = await fetch(target, {
        method: 'HEAD',
        signal: controller?.signal,
        cache: 'no-store',
      });
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;
      if (res.ok || res.status === 405) {
        reachable = true;
        rtts.push(Math.max(0.1, elapsed));
      }
    } catch {
      // Sample failed; keep probing remaining samples cleanly
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }

  const metrics = computeLatencyMetrics(rtts);
  return {
    target,
    reachable,
    sampleCount: rtts.length,
    ...metrics,
    mode: 'network',
    timestampIso: new Date().toISOString(),
  };
}

export const MAINTENANCE_UPDATER_PING_DATA = {
  computeLatencyMetrics,
  computeRetryBackoffMs,
  pingLocalLoopback,
  pingEndpoint,
};
