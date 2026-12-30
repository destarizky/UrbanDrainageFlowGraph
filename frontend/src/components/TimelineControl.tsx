import { Pause, Play, RotateCcw } from 'lucide-react';
import { TimelineStep } from '../types/drainage';

interface TimelineControlProps {
  timeline: TimelineStep[];
  currentStepIndex: number;
  isPlaying: boolean;
  playbackSpeed: number;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  onStepChange: (step: number) => void;
  onSpeedChange: (speed: number) => void;
}

export function TimelineControl({
  timeline,
  currentStepIndex,
  isPlaying,
  playbackSpeed,
  onPlay,
  onPause,
  onReset,
  onStepChange,
  onSpeedChange,
}: TimelineControlProps) {
  const lastStepIndex = Math.max(0, timeline.length - 1);
  const currentMinute = timeline[currentStepIndex]?.minute ?? 0;
  const finalMinute = timeline[lastStepIndex]?.minute ?? 0;

  return (
    <div className="absolute bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 sm:bottom-6">
      <div className="rounded-xl border border-slate-700 bg-slate-900/95 p-3 shadow-2xl backdrop-blur sm:p-4">
        <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={isPlaying ? onPause : onPlay}
              aria-label={isPlaying ? 'Jeda animasi' : 'Putar animasi'}
              title={isPlaying ? 'Jeda' : 'Putar'}
              className="flex-shrink-0 rounded-lg bg-emerald-600 p-3 text-white shadow-lg transition-colors hover:bg-emerald-700"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={onReset}
              aria-label="Kembali ke menit 0"
              title="Kembali ke menit 0"
              className="flex-shrink-0 rounded-lg border border-slate-700 bg-slate-800 p-3 text-slate-300 transition-colors hover:bg-slate-700"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
          </div>

          <div className="order-last w-full space-y-1.5 sm:order-none sm:min-w-0 sm:flex-1">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Menit 0</span>
              <span>Menit {finalMinute}</span>
            </div>
            <input
              type="range"
              min="0"
              max={lastStepIndex}
              value={Math.min(currentStepIndex, lastStepIndex)}
              onChange={(event) => onStepChange(Number(event.target.value))}
              aria-label="Posisi timeline simulasi"
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-emerald-500"
            />
            <div className="text-center text-sm font-medium text-white">
              Menit {currentMinute} / {finalMinute}
            </div>
          </div>

          <div className="ml-auto flex flex-shrink-0 gap-2 sm:ml-0">
            {[1, 2].map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => onSpeedChange(speed)}
                aria-pressed={playbackSpeed === speed}
                aria-label={`Kecepatan ${speed}x`}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${playbackSpeed === speed ? 'bg-emerald-600 text-white' : 'border border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-600'}`}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
