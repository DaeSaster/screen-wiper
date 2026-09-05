import React, { useRef } from 'react';
import {
  Camera,
  CameraOff,
  Wind,
  Volume2,
  VolumeX,
  Download,
  Sparkles,
  Hand,
} from 'lucide-react';
import { BackgroundType, WipeTool, FogEffect } from '../types';

interface ControlBarProps {
  cameraEnabled: boolean;
  onToggleCamera: () => void;
  backgroundType: BackgroundType;
  onChangeBackground: (type: BackgroundType) => void;
  wipeTool: WipeTool;
  onChangeWipeTool: (tool: WipeTool) => void;
  fogEffect: FogEffect;
  onChangeFogEffect: (effect: FogEffect) => void;
  showHandSkeleton: boolean;
  onToggleSkeleton: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onReFog: () => void;
  onSnapshot: () => void;
  onUploadImage: (url: string) => void;
  onClearAll: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  cameraEnabled,
  onToggleCamera,
  backgroundType,
  onChangeBackground,
  wipeTool,
  onChangeWipeTool,
  fogEffect,
  onChangeFogEffect,
  showHandSkeleton,
  onToggleSkeleton,
  soundEnabled,
  onToggleSound,
  onReFog,
  onSnapshot,
  onUploadImage,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onUploadImage(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-slate-900/85 backdrop-blur-xl border border-slate-700/60 rounded-2xl shadow-2xl text-slate-200 select-none">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Left Group: Core Actions */}
      <div className="flex items-center gap-2">
        {/* Re-Fog Button (Most important button) */}
        <button
          id="btn-refog"
          onClick={onReFog}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/30 text-xs font-semibold transition-all active:scale-95 cursor-pointer shadow-xs"
          title="Blow steam to re-fog screen"
        >
          <Wind className="w-4 h-4 text-sky-300" />
          <span>Blow Steam</span>
        </button>

        {/* Clear All Wipe */}
        <button
          id="btn-clear-all"
          onClick={onClearAll}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-slate-700 text-xs font-medium transition-all active:scale-95 cursor-pointer"
          title="Clear all fog instantly"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Wipe Clean</span>
        </button>

        {/* Camera Toggle */}
        <button
          id="btn-toggle-camera"
          onClick={onToggleCamera}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all active:scale-95 cursor-pointer ${
            cameraEnabled
              ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/30'
              : 'bg-slate-800/80 hover:bg-slate-700/80 text-slate-400 border-slate-700'
          }`}
          title={cameraEnabled ? 'Disable camera tracking' : 'Enable camera for hand tracking'}
        >
          {cameraEnabled ? <Camera className="w-3.5 h-3.5 text-emerald-400" /> : <CameraOff className="w-3.5 h-3.5 text-slate-400" />}
          <span>{cameraEnabled ? 'Camera On' : 'Use Camera'}</span>
        </button>
      </div>

      {/* Middle Group: Tools and Glass Style */}
      <div className="flex items-center flex-wrap gap-2">
        {/* Wipe Tool Selector */}
        <div className="flex items-center p-1 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
          <button
            id="tool-finger"
            onClick={() => onChangeWipeTool('finger')}
            className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer font-medium ${
              wipeTool === 'finger'
                ? 'bg-sky-500 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Finger (draw/write in fog)"
          >
            Finger
          </button>
          <button
            id="tool-palm"
            onClick={() => onChangeWipeTool('palm')}
            className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer font-medium ${
              wipeTool === 'palm'
                ? 'bg-sky-500 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Palm (wide wipe)"
          >
            Palm
          </button>
          <button
            id="tool-sponge"
            onClick={() => onChangeWipeTool('sponge')}
            className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer font-medium ${
              wipeTool === 'sponge'
                ? 'bg-sky-500 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Sponge"
          >
            Sponge
          </button>
          <button
            id="tool-squeegee"
            onClick={() => onChangeWipeTool('squeegee')}
            className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer font-medium ${
              wipeTool === 'squeegee'
                ? 'bg-sky-500 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Squeegee"
          >
            Squeegee
          </button>
        </div>

        {/* Fog Style Dropdown */}
        <div className="relative">
          <select
            id="select-fog-style"
            value={fogEffect}
            onChange={(e) => onChangeFogEffect(e.target.value as FogEffect)}
            aria-label="Select fog effect"
            className="appearance-none px-3 py-2 pr-7 rounded-xl bg-slate-950/70 border border-slate-800 text-xs font-medium text-slate-300 hover:border-slate-700 transition-all cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-sky-500"
          >
            <option value="steamy_mirror">Steamy Mirror</option>
            <option value="rainy_window">Rainy Window</option>
            <option value="winter_frost">Winter Frost</option>
          </select>
          <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-[10px]">
            ▼
          </div>
        </div>

        {/* Background View Dropdown */}
        <div className="relative">
          <select
            id="select-background"
            value={backgroundType}
            onChange={(e) => {
              if (e.target.value === 'custom_picker') {
                fileInputRef.current?.click();
              } else {
                onChangeBackground(e.target.value as BackgroundType);
              }
            }}
            aria-label="Select background image"
            className="appearance-none px-3 py-2 pr-7 rounded-xl bg-slate-950/70 border border-slate-800 text-xs font-medium text-slate-300 hover:border-slate-700 transition-all cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-sky-500"
          >
            <option value="webcam">Live Webcam</option>
            <option value="rainy_city">Rainy City Night</option>
            <option value="forest_mist">Misty Forest</option>
            <option value="neon_night">Neon Tokyo</option>
            {backgroundType === 'custom' && <option value="custom">Custom Photo</option>}
            <option value="custom_picker">+ Upload Photo...</option>
          </select>
          <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-[10px]">
            ▼
          </div>
        </div>
      </div>

      {/* Right Group: Utilities & Toggles */}
      <div className="flex items-center gap-1.5">
        {/* Hand Skeleton Overlay Toggle */}
        <button
          id="btn-toggle-skeleton"
          onClick={onToggleSkeleton}
          className={`p-2 rounded-xl border text-xs transition-all cursor-pointer ${
            showHandSkeleton
              ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
              : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200'
          }`}
          title={showHandSkeleton ? 'Hide hand tracking bones' : 'Show hand tracking bones'}
        >
          <Hand className="w-3.5 h-3.5" />
        </button>

        {/* Sound Toggle */}
        <button
          id="btn-toggle-sound"
          onClick={onToggleSound}
          className={`p-2 rounded-xl border text-xs transition-all cursor-pointer ${
            soundEnabled
              ? 'bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white'
              : 'bg-slate-900/60 text-slate-500 border-slate-800'
          }`}
          title={soundEnabled ? 'Mute glass wiping squeaks' : 'Enable glass wiping squeaks'}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        </button>

        {/* Snapshot */}
        <button
          id="btn-snapshot"
          onClick={onSnapshot}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-slate-700 text-xs transition-all cursor-pointer hover:text-white"
          title="Save wiped image snapshot"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
