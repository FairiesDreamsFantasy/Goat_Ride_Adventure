import { sharedSoundRuntimePipeline } from '../DSP/Runtimes';

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  queue?: boolean;
  onCancel?: () => void;
}

let activeSafetyTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSpeakTimer: ReturnType<typeof setTimeout> | null = null;
let speechGeneration = 0;

function isAppleTouchPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua)) return true;
  return navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
}

export const cancelSpeech = () => {
  speechGeneration++;
  sharedSoundRuntimePipeline.dispatchTtsEvent('cancel');
  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  if (activeSafetyTimer) {
    clearTimeout(activeSafetyTimer);
    activeSafetyTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    sharedSoundRuntimePipeline.runSafeAudio(() => {
      window.speechSynthesis.cancel();
    }, undefined);
  }
};

export const speak = (text: string, onEnd?: () => void, options?: SpeakOptions) => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return;
  }

  const token = ++speechGeneration;
  let wasSpeaking = false;

  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }

  if (!options?.queue) {
    if (activeSafetyTimer) {
      clearTimeout(activeSafetyTimer);
      activeSafetyTimer = null;
    }
    try {
      wasSpeaking = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = options?.rate ?? 1.1;
  utterance.pitch = options?.pitch ?? 1.0;
  if (typeof options?.volume === 'number') {
    utterance.volume = Math.max(0, Math.min(1, options.volume));
  }

  if (onEnd || options?.onCancel) {
    let callbackCalled = false;
    const triggerEnd = () => {
      if (!callbackCalled) {
        callbackCalled = true;
        if (activeSafetyTimer && token === speechGeneration) {
          clearTimeout(activeSafetyTimer);
          activeSafetyTimer = null;
        }
        onEnd?.();
      }
    };

    utterance.onend = triggerEnd;
    utterance.onerror = (ev: SpeechSynthesisErrorEvent) => {
      if (ev.error === 'canceled' || ev.error === 'interrupted') {
        if (!callbackCalled) {
          callbackCalled = true;
          options?.onCancel?.();
        }
        return;
      }
      triggerEnd();
    };

    if (onEnd) {
      const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
      const rate = utterance.rate || 1.0;
      const estimatedDurationMs = ((wordCount / (2.2 * rate)) * 1000) + 1500;
      activeSafetyTimer = setTimeout(triggerEnd, Math.max(2000, estimatedDurationMs));
    }
  }

  const dispatchSpeak = () => {
    if (token !== speechGeneration) return;
    sharedSoundRuntimePipeline.dispatchTtsEvent(`speak:${text.slice(0, 24)}`);
    sharedSoundRuntimePipeline.runSafeAudio(() => {
      window.speechSynthesis.speak(utterance);
    }, undefined);
  };

  if (wasSpeaking && isAppleTouchPlatform()) {
    pendingSpeakTimer = setTimeout(() => {
      pendingSpeakTimer = null;
      dispatchSpeak();
    }, 35);
  } else {
    dispatchSpeak();
  }
};
