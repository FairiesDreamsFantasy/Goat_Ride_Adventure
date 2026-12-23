import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AIDomCoordinator,
  computeInterstitialProgress,
  computeInterstitialViewportGeometry,
  resolveInterstitialConfig
} from '../AI/In-Game';
import { DomFocusCoordinator, DomScrollLockController } from '../Dom';

interface InterstitialAdProps {
  onComplete: () => void;
  level?: number;
}

export default function InterstitialAd({ onComplete, level }: InterstitialAdProps) {
  const adConfig = useMemo(() => resolveInterstitialConfig(level), [level]);
  const [secondsLeft, setSecondsLeft] = useState(adConfig.durationSeconds);
  const [geometry, setGeometry] = useState(() => computeInterstitialViewportGeometry());

  const modalCardRef = useRef<HTMLDivElement>(null);
  const adSlotRef = useRef<HTMLDivElement>(null);
  const skipButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    AIDomCoordinator.activateScreen('interstitial_ad');
    DomFocusCoordinator.captureCurrentFocus();
    DomScrollLockController.acquire('interstitial_ad_modal', 'Interstitial advertisement modal');
    DomFocusCoordinator.focusElementSafely(skipButtonRef.current, true);

    const handleResize = () => {
      setGeometry(computeInterstitialViewportGeometry(window.innerWidth, window.innerHeight));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onComplete();
        return;
      }
      DomFocusCoordinator.trapTabCycleWithin(modalCardRef.current, e);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown, true);
      DomScrollLockController.release('interstitial_ad_modal');
    };
  }, [onComplete]);

  useEffect(() => {
    // Dynamically ensure Revive Adserver async script executes when modal mounts
    if (typeof document === 'undefined' || !adSlotRef.current) return;
    const slotEl = adSlotRef.current;

    const constrainInjectedAdNodes = () => {
      const iframes = slotEl.querySelectorAll('iframe');
      iframes.forEach(frame => {
        frame.removeAttribute('allow');
        frame.style.maxWidth = '100%';
        frame.style.maxHeight = `${geometry.adSlotMinHeightPx}px`;
        frame.style.width = '100%';
        frame.style.height = `${geometry.adSlotMinHeightPx}px`;
      });
    };

    const observer = new MutationObserver(() => {
      constrainInjectedAdNodes();
    });
    observer.observe(slotEl, { childList: true, subtree: true });
    constrainInjectedAdNodes();

    const existingScript = document.querySelector(
      `script[data-revive-async="${adConfig.reviveId}"]`
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.async = true;
      script.src = adConfig.reviveScriptSrc;
      script.dataset.reviveAsync = adConfig.reviveId;
      slotEl.appendChild(script);
    }

    return () => {
      observer.disconnect();
      // Neutralize and purge injected third-party ad iframes/scripts immediately on Skip/Close
      const iframes = slotEl.querySelectorAll('iframe');
      iframes.forEach(frame => {
        try {
          frame.src = 'about:blank';
        } catch {}
        frame.remove();
      });
      const scripts = slotEl.querySelectorAll('script');
      scripts.forEach(s => s.remove());
    };
  }, [adConfig.reviveId, adConfig.reviveScriptSrc, geometry.adSlotMinHeightPx]);

  useEffect(() => {
    const durationMs = adConfig.durationSeconds * 1000;
    const endTimeMs = Date.now() + durationMs;
    setSecondsLeft(adConfig.durationSeconds);

    const timer = setTimeout(() => {
      onComplete();
    }, durationMs);

    const interval = setInterval(() => {
      const remainingMs = Math.max(0, endTimeMs - Date.now());
      setSecondsLeft(Math.ceil(remainingMs / 1000));
    }, 250);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [onComplete, adConfig.durationSeconds]);

  const progress = computeInterstitialProgress(secondsLeft, adConfig.durationSeconds);

  const modalMarkup = (
    <div
      id="Interstitial_Ad"
      role="dialog"
      aria-modal="true"
      aria-labelledby="Interstitial_Ad_Title"
      className="fixed inset-0 z-[500] w-screen h-[100dvh] bg-black/80 backdrop-blur-sm grid place-items-center overflow-y-auto"
      style={{ padding: `${geometry.outerGutterPx}px` }}
    >
      <div
        ref={modalCardRef}
        className="w-full bg-white text-zinc-900 rounded-2xl shadow-2xl border border-emerald-900/15 grid grid-rows-[auto_1fr_auto] p-6 sm:p-8 overflow-y-auto"
        style={{
          maxWidth: `${geometry.modalMaxWidthPx}px`,
          maxHeight: `${geometry.modalMaxHeightPx}px`,
          gap: `${geometry.verticalSectionGapPx}px`
        }}
      >
        {/* Decorative header & monotonic countdown remain silent for screen readers */}
        <div
          aria-hidden={adConfig.screenReaderSilent}
          className="flex flex-col items-center text-center gap-2"
        >
          <div
            id="Interstitial_Ad_Title"
            className="text-lg sm:text-xl font-bold uppercase tracking-widest text-[#14532d]"
          >
            {adConfig.headerTitle}
          </div>
          <div className="text-xs sm:text-sm font-semibold tracking-wider text-gray-500">
            Game will resume automatically in{' '}
            <span className="font-mono text-base sm:text-lg text-emerald-600 font-bold">
              {secondsLeft}
            </span>{' '}
            seconds
          </div>
          <div className="w-full max-w-xs h-1.5 bg-gray-100 rounded-full overflow-hidden mt-1">
            <div
              className="h-full bg-emerald-600 transition-[width] duration-200 ease-linear"
              style={{ width: `${progress.remainingPercent}%` }}
            />
          </div>
        </div>

        <div
          id="Advertisement"
          ref={adSlotRef}
          aria-hidden={adConfig.screenReaderSilent}
          className="flex items-center justify-center w-full border-t border-b border-gray-100 py-4 overflow-hidden [&_iframe]:max-w-full [&_iframe]:max-h-full"
          style={{
            minHeight: `${geometry.adSlotMinHeightPx}px`,
            maxHeight: `${geometry.adSlotMinHeightPx + 32}px`
          }}
        >
          {/* Revive Adserver Asynchronous JS Tag - Generated with Revive Adserver v5.5.2 */}
          <ins
            data-revive-zoneid={adConfig.reviveZoneId}
            data-revive-id={adConfig.reviveId}
          ></ins>
        </div>

        <div className="flex items-center justify-center">
          <button
            ref={skipButtonRef}
            type="button"
            onClick={onComplete}
            className="px-8 py-3.5 bg-[#14532d] text-white font-bold uppercase tracking-wider rounded-2xl shadow-lg hover:bg-green-700 active:scale-95 transition-all text-base sm:text-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
          >
            {adConfig.skipButtonLabel}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalMarkup, document.body);
  }
  return modalMarkup;
}
