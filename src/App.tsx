/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { HelpCircle, X, Hand, Camera, Wind } from 'lucide-react';
import { BackgroundType, WipeTool, FogEffect } from './types';
import { FrostedCanvas } from './components/FrostedCanvas';
import { ControlBar } from './components/ControlBar';
import { HandStatusBadge } from './components/HandStatusBadge';

export default function App() {
  // Camera & Tracking
  const [cameraEnabled, setCameraEnabled] = useState<boolean>(true);
  const [started, setStarted] = useState<boolean>(false);
  const [showHandSkeleton, setShowHandSkeleton] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Tools & Appearance
  const [wipeTool, setWipeTool] = useState<WipeTool>('finger');
  const [fogEffect, setFogEffect] = useState<FogEffect>('steamy_mirror');
  const [backgroundType, setBackgroundType] = useState<BackgroundType>('webcam');
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);

  // Status state
  const [wipePercent, setWipePercent] = useState<number>(0);
  const [status, setStatus] = useState<{
    cameraActive: boolean;
    cameraError: string | null;
    modelLoading: boolean;
    modelStatusText: string;
    handsCount: number;
  }>({
    cameraActive: false,
    cameraError: null,
    modelLoading: false,
    modelStatusText: '',
    handsCount: 0,
  });

  // Action triggers
  const [reFogTrigger, setReFogTrigger] = useState<number>(0);
  const [clearAllTrigger, setClearAllTrigger] = useState<number>(0);
  const [snapshotTrigger, setSnapshotTrigger] = useState<number>(0);
  const [showHelp, setShowHelp] = useState<boolean>(false);

  const handleUploadCustomImage = (url: string) => {
    setCustomImageUrl(url);
    setBackgroundType('custom');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans text-slate-100 flex flex-col">
      {/* Top Floating Navigation Header */}
      <header className="absolute top-0 left-0 right-0 z-30 p-3 sm:p-4 flex items-center justify-between gap-3 pointer-events-none">
        {/* Title & Brand */}
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-900/80 backdrop-blur-xl border border-slate-700/60 shadow-xl">
          <div className="w-8 h-8 rounded-xl bg-linear-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-inner">
            <Wind className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-white leading-tight">
              Frosted Screen Wiper
            </h1>
            <p className="text-[11px] text-slate-400 font-normal leading-none hidden sm:block">
              Wipe off blurred condensation with your hands
            </p>
          </div>
        </div>

        {/* Center: Realtime Hand Tracking Status Badge */}
        <div className="pointer-events-auto hidden md:flex items-center">
          <HandStatusBadge
            cameraActive={status.cameraActive}
            cameraError={status.cameraError}
            modelLoading={status.modelLoading}
            modelStatusText={status.modelStatusText}
            handsCount={status.handsCount}
            wipePercent={wipePercent}
          />
        </div>

        {/* Right: Help Button */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            id="btn-help-guide"
            onClick={() => setShowHelp(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800/90 text-slate-300 hover:text-white backdrop-blur-xl border border-slate-700/60 text-xs font-medium transition-all shadow-lg cursor-pointer"
            title="How to wipe with hands"
          >
            <HelpCircle className="w-4 h-4 text-sky-400" />
            <span className="hidden sm:inline">How It Works</span>
          </button>
        </div>
      </header>

      {/* Main Frosted Canvas Engine */}
      <main className="relative flex-1 w-full h-full overflow-hidden">
        <FrostedCanvas
          cameraEnabled={cameraEnabled}
          started={started}
          backgroundType={backgroundType}
          customImageUrl={customImageUrl}
          wipeTool={wipeTool}
          fogEffect={fogEffect}
          showHandSkeleton={showHandSkeleton}
          soundEnabled={soundEnabled}
          onWipePercentChange={setWipePercent}
          onStatusChange={setStatus}
          reFogTrigger={reFogTrigger}
          clearAllTrigger={clearAllTrigger}
          snapshotTrigger={snapshotTrigger}
        />

        {!started && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6 text-center transition-opacity duration-700">
            <div className="pointer-events-auto max-w-md p-6 rounded-3xl bg-slate-950/60 backdrop-blur-md border border-white/10 shadow-2xl text-slate-200">
              <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300">
                <Camera className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-white mb-1">
                {status.cameraError ? 'Camera unavailable' : status.cameraActive ? 'Camera ready' : 'Opening camera...'}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {status.cameraError
                  ? 'Another app may be using your webcam. Close it, then toggle Camera Off and On to try again.'
                  : 'You are visible behind the glass. Press Start, then move your hand across the screen to wipe the blur.'}
              </p>
              <button
                type="button"
                onClick={() => setStarted(true)}
                disabled={!status.cameraActive || status.modelLoading}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-700 disabled:text-slate-400 text-white text-sm font-semibold transition-colors cursor-pointer disabled:cursor-wait"
              >
                <Hand className="w-4 h-4" />
                {status.cameraError ? 'Camera Unavailable' : status.modelLoading ? 'Preparing Camera...' : 'Start'}
              </button>
            </div>
          </div>
        )}

        {/* Mobile status badge if screen is narrow */}
        <div className="md:hidden absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <HandStatusBadge
            cameraActive={status.cameraActive}
            cameraError={status.cameraError}
            modelLoading={status.modelLoading}
            modelStatusText={status.modelStatusText}
            handsCount={status.handsCount}
            wipePercent={wipePercent}
          />
        </div>
      </main>

      {/* Bottom Floating Control Bar */}
      <footer className="absolute bottom-4 left-0 right-0 z-30 px-3 pointer-events-none">
        <div className="pointer-events-auto">
          <ControlBar
            cameraEnabled={cameraEnabled}
            onToggleCamera={() => setCameraEnabled((prev) => !prev)}
            backgroundType={backgroundType}
            onChangeBackground={setBackgroundType}
            wipeTool={wipeTool}
            onChangeWipeTool={setWipeTool}
            fogEffect={fogEffect}
            onChangeFogEffect={setFogEffect}
            showHandSkeleton={showHandSkeleton}
            onToggleSkeleton={() => setShowHandSkeleton((prev) => !prev)}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onReFog={() => setReFogTrigger((prev) => prev + 1)}
            onSnapshot={() => setSnapshotTrigger((prev) => prev + 1)}
            onUploadImage={handleUploadCustomImage}
            onClearAll={() => setClearAllTrigger((prev) => prev + 1)}
          />
        </div>
      </footer>

      {/* Guide & Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg p-6 rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl text-slate-200">
            <button
              onClick={() => setShowHelp(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400">
                <Hand className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">How to Wipe the Screen</h3>
                <p className="text-xs text-slate-400">Natural hand gestures on camera</p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs text-slate-300">
              <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/50 flex gap-3">
                <div className="w-7 h-7 shrink-0 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center font-bold text-xs">
                  1
                </div>
                <div>
                  <h4 className="font-semibold text-white mb-0.5">Index Finger Wiping</h4>
                  <p className="text-slate-400">
                    Extend your index finger towards the camera. Move it around to draw messages, hearts, or write your name into the condensation!
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/50 flex gap-3">
                <div className="w-7 h-7 shrink-0 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-xs">
                  2
                </div>
                <div>
                  <h4 className="font-semibold text-white mb-0.5">Closed Fist Wiping</h4>
                  <p className="text-slate-400">
                    Close your hand into a fist and move it across the glass to wipe away the blur.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/50 flex gap-3">
                <div className="w-7 h-7 shrink-0 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-xs">
                  3
                </div>
                <div>
                  <h4 className="font-semibold text-white mb-0.5">Blow Steam & Re-Fog</h4>
                  <p className="text-slate-400">
                    Click the <strong>Blow Steam</strong> button to mist the glass right back up with realistic hot condensation and water droplets.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/50 flex gap-3">
                <div className="w-7 h-7 shrink-0 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-xs">
                  4
                </div>
                <div>
                  <h4 className="font-semibold text-white mb-0.5">Custom Backgrounds & Photos</h4>
                  <p className="text-slate-400">
                    You can wipe off the steam to reveal your live webcam mirror, scenic rainy city lights, or upload any photo to hide it under the fog!
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setShowHelp(false)}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-medium text-xs transition-colors cursor-pointer"
              >
                Got It, Let's Wipe!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
