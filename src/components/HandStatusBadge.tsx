import { Hand, Camera, CheckCircle2, AlertCircle } from 'lucide-react';

interface HandStatusBadgeProps {
  cameraActive: boolean;
  cameraError: string | null;
  modelLoading: boolean;
  modelStatusText: string;
  handsCount: number;
  lastWipeType?: string;
  wipePercent: number;
}

export function HandStatusBadge({
  cameraActive,
  cameraError,
  modelLoading,
  modelStatusText,
  handsCount,
  wipePercent,
}: HandStatusBadgeProps) {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-700/60 shadow-lg text-xs font-medium text-slate-200 select-none">
      {modelLoading ? (
        <>
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          <span>{modelStatusText || 'Loading vision model...'}</span>
        </>
      ) : cameraError ? (
        <>
          <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
          <span className="text-rose-200">Camera unavailable</span>
        </>
      ) : cameraActive ? (
        handsCount > 0 ? (
          <>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Hand className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-emerald-300">
              {handsCount === 1 ? 'Hand Tracked' : `${handsCount} Hands Tracked`}
            </span>
          </>
        ) : (
          <>
            <Camera className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-sky-200">Wave hand in front of camera to wipe</span>
          </>
        )
      ) : (
        <>
          <Camera className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-300">Camera is off</span>
        </>
      )}

      <div className="w-px h-3.5 bg-slate-700 mx-0.5" />

      {/* Progress pill */}
      <div className="flex items-center gap-1.5 pl-0.5">
        <div className="w-14 h-1.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
          <div
            className="h-full bg-linear-to-r from-sky-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.round(wipePercent))}%` }}
          />
        </div>
        <span className="text-[11px] text-slate-300 min-w-7 text-right">
          {Math.round(wipePercent)}%
        </span>
        {wipePercent >= 90 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
      </div>
    </div>
  );
}
