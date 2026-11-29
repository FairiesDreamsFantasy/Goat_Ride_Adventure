/**
 * System/Registry/Hardware_Virtualization/General/index.tsx
 * Canonical Hardware Virtualization Registry (CPU, RAM, Video_Card, Sound_Card, GPU)
 */

import {
  CPUEmulator,
  RAMEmulator,
  VideoCardEmulator,
  SoundCardEmulator,
  GPUEmulator,
  type CPURegisters,
  type PSGChannel,
} from '../../../Hardware_Virtualization';
import { VirtualSystem } from '../../../SystemCore';

export type VirtualHardwareUnitId = 'cpu' | 'ram' | 'video_card' | 'sound_card' | 'gpu';

export interface VirtualHardwareUnitDescriptor {
  readonly id: VirtualHardwareUnitId;
  readonly label: string;
  readonly modulePath: string;
  readonly architectureSpec: string;
}

export interface VirtualHardwareProfile {
  readonly system: VirtualSystem;
  readonly cpu: CPUEmulator;
  readonly ram: RAMEmulator;
  readonly videoCard: VideoCardEmulator;
  readonly soundCard: SoundCardEmulator;
  readonly gpu: GPUEmulator;
}

export interface HardwareVirtualizationVerificationReport {
  valid: boolean;
  unitCount: number;
  ramBytes: number;
  psgChannels: number;
  initialRegisters: CPURegisters;
  issues: string[];
}

export const HARDWARE_VIRTUALIZATION_UNITS: ReadonlyArray<VirtualHardwareUnitDescriptor> = [
  {
    id: 'cpu',
    label: 'Emulated 64-bit Quad-Core / 16-bit Register Core',
    modulePath: 'System/Hardware_Virtualization/CPU',
    architectureSpec: 'PC/SP/A/X/Y/SR 16-bit wrap bus (reset SP=0xFD, SR=0x30)',
  },
  {
    id: 'ram',
    label: '64KB High-Speed Emulated System Bus RAM',
    modulePath: 'System/Hardware_Virtualization/RAM',
    architectureSpec: '65536-byte Uint8Array address space (0x0000..0xFFFF)',
  },
  {
    id: 'video_card',
    label: 'Retro VGA/CGA 16KB VRAM Scanline Controller',
    modulePath: 'System/Hardware_Virtualization/Video_Card',
    architectureSpec: '16384-byte VRAM buffer with mode switching',
  },
  {
    id: 'sound_card',
    label: '3-Channel PSG & 32-Voice High-Definition Sound Card',
    modulePath: 'System/Hardware_Virtualization/Sound_Card',
    architectureSpec: 'Programmable Sound Generator frequency/volume registers',
  },
  {
    id: 'gpu',
    label: 'N64-Enhanced Polygonal Texture & Blitter GPU',
    modulePath: 'System/Hardware_Virtualization/GPU',
    architectureSpec: 'Polygon draw-call rasterization & telemetry counter',
  },
];

export function createVirtualHardwareProfile(ramSizeBytes: number = 65536): VirtualHardwareProfile {
  return {
    system: new VirtualSystem(),
    cpu: new CPUEmulator(),
    ram: new RAMEmulator(ramSizeBytes),
    videoCard: new VideoCardEmulator(),
    soundCard: new SoundCardEmulator(),
    gpu: new GPUEmulator(),
  };
}

export function verifyHardwareVirtualizationRegistry(): HardwareVirtualizationVerificationReport {
  const issues: string[] = [];
  const profile = createVirtualHardwareProfile();

  const initialRegisters = profile.cpu.getRegisters();
  if (initialRegisters.pc !== 0 || initialRegisters.sp !== 0xfd || initialRegisters.sr !== 0x30) {
    issues.push('CPU initial register reset vector mismatch.');
  }
  profile.cpu.executeCycle();
  if (profile.cpu.getRegisters().pc !== 1) {
    issues.push('CPU executeCycle failed to increment program counter.');
  }

  profile.ram.writeByte(0x0100, 0xa5);
  if (profile.ram.readByte(0x0100) !== 0xa5) {
    issues.push('RAM read/write loopback verification failed.');
  }

  profile.videoCard.writeVRAM(16, 0x5a);
  if (profile.videoCard.readVRAM(16) !== 0x5a) {
    issues.push('Video_Card VRAM read/write loopback failed.');
  }

  const channels: PSGChannel[] = profile.soundCard.getChannels();
  if (channels.length !== 3) {
    issues.push(`Expected 3 PSG channels on Sound_Card, found ${channels.length}.`);
  }

  profile.gpu.drawPolygon([
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 5, y: 10 },
  ]);
  if (profile.gpu.getDrawCallsCount() !== 1) {
    issues.push('GPU drawPolygon counter failed to increment.');
  }
  profile.gpu.resetStats();

  return {
    valid: issues.length === 0,
    unitCount: HARDWARE_VIRTUALIZATION_UNITS.length,
    ramBytes: 65536,
    psgChannels: channels.length,
    initialRegisters,
    issues,
  };
}

export const REGISTRY_HARDWARE_VIRTUALIZATION_DATA = {
  HARDWARE_VIRTUALIZATION_UNITS,
  createVirtualHardwareProfile,
  verifyHardwareVirtualizationRegistry,
};
