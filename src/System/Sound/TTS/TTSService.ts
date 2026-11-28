export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  queue?: boolean;
  onCancel?: () => void;
}

let activeSafetyTimer: ReturnType<typeof setTimeout> | null = null;
let speechGeneration = 0;

export const cancelSpeech = () => {
  speechGeneration++;
  if (activeSafetyTimer) {
    clearTimeout(activeSafetyTimer);
    activeSafetyTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors in restricted environments
    }
  }
};

export const speak = (text: string, onEnd?: () => void, options?: SpeakOptions) => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return;
  }

  const token = ++speechGeneration;

  if (!options?.queue) {
    if (activeSafetyTimer) {
      clearTimeout(activeSafetyTimer);
      activeSafetyTimer = null;
    }
    try {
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

  try {
    window.speechSynthesis.speak(utterance);
  } catch {
    if (onEnd) onEnd();
  }
};
