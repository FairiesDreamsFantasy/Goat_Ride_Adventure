/**
 * System/Maintenance/Updater/Handshake/General/index.tsx
 * Protocol Handshake Challenge/Response Negotiation & FNV-1a Integrity Tokens
 */

import { SYSTEM_VERSION_MANIFEST, isVersionCompatible } from '../../../Version';

export type UpdaterCapability = 'assets' | 'registry' | 'acoustics' | 'bundle';

export interface HandshakeChallenge {
  nonce: string;
  clientVersion: string;
  protocolRevision: number;
  capabilities: ReadonlyArray<UpdaterCapability>;
  issuedAtMs: number;
}

export interface HandshakeResponse {
  accepted: boolean;
  nonce: string;
  serverVersion: string;
  digestHex: string;
  negotiatedCapabilities: UpdaterCapability[];
  reason?: string;
}

export function fnv1a32Hex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function createHandshakeChallenge(
  nonceSeed: string = `${Date.now()}`,
  capabilities: ReadonlyArray<UpdaterCapability> = ['assets', 'registry', 'acoustics', 'bundle']
): HandshakeChallenge {
  const nonce = fnv1a32Hex(`gra-nonce:${nonceSeed}:${SYSTEM_VERSION_MANIFEST.appVersion}`);
  return {
    nonce,
    clientVersion: SYSTEM_VERSION_MANIFEST.appVersion,
    protocolRevision: SYSTEM_VERSION_MANIFEST.protocolRevision,
    capabilities: [...capabilities],
    issuedAtMs: Date.now(),
  };
}

export function computeHandshakeDigest(
  nonce: string,
  clientVersion: string,
  serverVersion: string,
  protocolRevision: number
): string {
  return fnv1a32Hex(`${nonce}|${clientVersion}|${serverVersion}|rev=${protocolRevision}`);
}

export function negotiateHandshake(
  challenge: HandshakeChallenge,
  remoteVersion: string = SYSTEM_VERSION_MANIFEST.appVersion,
  remoteCapabilities: ReadonlyArray<UpdaterCapability> = ['assets', 'registry', 'acoustics', 'bundle']
): HandshakeResponse {
  if (!challenge.nonce || challenge.nonce.length < 8) {
    return {
      accepted: false,
      nonce: challenge.nonce,
      serverVersion: remoteVersion,
      digestHex: '00000000',
      negotiatedCapabilities: [],
      reason: 'INVALID_HANDSHAKE_NONCE',
    };
  }

  let compatible = false;
  try {
    compatible = isVersionCompatible(remoteVersion);
  } catch {
    compatible = false;
  }

  if (!compatible) {
    return {
      accepted: false,
      nonce: challenge.nonce,
      serverVersion: remoteVersion,
      digestHex: '00000000',
      negotiatedCapabilities: [],
      reason: `INCOMPATIBLE_REMOTE_VERSION:${remoteVersion}`,
    };
  }

  const negotiatedCapabilities = challenge.capabilities.filter((cap) =>
    remoteCapabilities.includes(cap)
  );
  const digestHex = computeHandshakeDigest(
    challenge.nonce,
    challenge.clientVersion,
    remoteVersion,
    challenge.protocolRevision
  );

  return {
    accepted: negotiatedCapabilities.length > 0,
    nonce: challenge.nonce,
    serverVersion: remoteVersion,
    digestHex,
    negotiatedCapabilities,
    reason: negotiatedCapabilities.length > 0 ? undefined : 'NO_SHARED_CAPABILITIES',
  };
}

export function verifyHandshakeResponse(
  challenge: HandshakeChallenge,
  response: HandshakeResponse
): boolean {
  if (!response.accepted || response.nonce !== challenge.nonce) return false;
  const expected = computeHandshakeDigest(
    challenge.nonce,
    challenge.clientVersion,
    response.serverVersion,
    challenge.protocolRevision
  );
  return response.digestHex === expected && response.negotiatedCapabilities.length > 0;
}

export const MAINTENANCE_UPDATER_HANDSHAKE_DATA = {
  fnv1a32Hex,
  createHandshakeChallenge,
  computeHandshakeDigest,
  negotiateHandshake,
  verifyHandshakeResponse,
};
