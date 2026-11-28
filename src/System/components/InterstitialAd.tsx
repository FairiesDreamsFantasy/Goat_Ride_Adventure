import React, { useEffect, useMemo, useState } from 'react';
import {
  AIDomCoordinator,
  resolveInterstitialConfig
} from '../AI/In-Game';

interface InterstitialAdProps {
  onComplete: () => void;
  level?: number;
}

export default function InterstitialAd({ onComplete, level }: InterstitialAdProps) {
  const adConfig = useMemo(() => resolveInterstitialConfig(level), [level]);
  const [secondsLeft, setSecondsLeft] = useState(adConfig.durationSeconds);

  useEffect(() => {
    AIDomCoordinator.activateScreen('interstitial_ad');
  }, []);

  useEffect(() => {
    setSecondsLeft(adConfig.durationSeconds);
    const timer = setTimeout(() => {
      onComplete();
    }, adConfig.durationSeconds * 1000);

    const interval = setInterval(() => {
      setSecondsLeft(prev => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [onComplete, adConfig.durationSeconds]);

  return (
    <div
      className="fixed inset-0 z-[500] bg-white flex flex-col items-center justify-center p-8"
      id="Interstitial_Ad"
    >
      {/* Decorative & countdown sections stay quiet for screen readers (no aria-live, no TTS) */}
      <div aria-hidden={adConfig.screenReaderSilent} className="flex flex-col items-center w-full">
        <div className="text-xl font-bold uppercase tracking-widest text-[#14532d] mb-4">
          {adConfig.headerTitle}
        </div>
        <div className="text-sm font-semibold tracking-wider text-gray-500 mb-8">
          Game will resume automatically in{' '}
          <span className="font-mono text-lg text-emerald-600 font-bold">{secondsLeft}</span> seconds
        </div>

        <div
          id="Advertisement"
          className="flex items-center justify-center min-h-[250px] w-full border-t border-b border-gray-100 py-8"
        >
          {/* Revive Adserver Asynchronous JS Tag - Generated with Revive Adserver v5.5.2 */}
          <ins
            data-revive-zoneid={adConfig.reviveZoneId}
            data-revive-id={adConfig.reviveId}
          ></ins>
          <script async src={adConfig.reviveScriptSrc}></script>
        </div>
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="mt-12 px-8 py-4 bg-[#14532d] text-white font-bold uppercase tracking-wider rounded-2xl shadow-lg hover:bg-green-700 active:scale-95 transition-all text-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
      >
        {adConfig.skipButtonLabel}
      </button>
    </div>
  );
}

