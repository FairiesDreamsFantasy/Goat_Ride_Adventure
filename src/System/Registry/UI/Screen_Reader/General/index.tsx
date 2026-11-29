/**
 * System/Registry/UI/Screen_Reader/General/index.tsx
 * Canonical UI Registry for Assistive Live Regions & On-Demand Narration Policy
 */

import { DOM_ELEMENT_IDS } from '../../../../Dom';

export interface ScreenReaderRegistrySpec {
  readonly moduleId: 'screen_reader';
  readonly liveRegionElementId: string;
  readonly ariaLivePolicy: 'polite';
  readonly suppressesInterstitialNarration: true;
  readonly suppressesRepetitiveJumpNarration: true;
  readonly onDemandInspectionKeys: ReadonlyArray<string>;
}

export const SCREEN_READER_REGISTRY: ScreenReaderRegistrySpec = {
  moduleId: 'screen_reader',
  liveRegionElementId: DOM_ELEMENT_IDS.LIVE_REGION,
  ariaLivePolicy: 'polite',
  suppressesInterstitialNarration: true,
  suppressesRepetitiveJumpNarration: true,
  onDemandInspectionKeys: ['KeyB', 'KeyA', 'KeyW', 'KeyC', 'Digit3', 'KeyR', 'KeyO'],
};

export function getScreenReaderRegistry(): ScreenReaderRegistrySpec {
  return SCREEN_READER_REGISTRY;
}

export const REGISTRY_UI_SCREEN_READER_DATA = {
  SCREEN_READER_REGISTRY,
  getScreenReaderRegistry,
};
