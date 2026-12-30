import { Network, WeatherCurrentResponse } from '../types/drainage';
import { ChevronLeft, ChevronRight, CloudRain, LoaderCircle, X } from 'lucide-react';
import { useState } from 'react';
import { GraphValidationIssue } from '../utils/graphValidation';
import { GraphValidationNotice } from './GraphValidationNotice';

interface SimulationControlsProps {
  rainIntensity: number;
  durationMin: number;
  edgeOverrides: Record<string, number>;
  onRainIntensityChange: (value: number) => void;
  onDurationChange: (value: number) => void;
  onRemoveOverride: (edgeId: string) => void;
  onResetScenario: () => void;
  onRunSimulation: () => void;
  weather: WeatherCurrentResponse | null;
  weatherMode: 'realtime' | 'manual';
  weatherLoading: boolean;
  weatherError: string | null;
  onUseRealtimeWeather: () => void;
  onScenarioPreset: (preset: 'normal' | 'extreme' | 'critical') => void;
  isLoading: boolean;
  validationIssues: GraphValidationIssue[];
  onSelectValidationIssue: (issue: GraphValidationIssue) => void;
}

function getRainCategory(intensity: number): string {
  if (intensity <= 20) return 'Ringan';
  if (intensity <= 50) return 'Sedang';
  if (intensity <= 100) return 'Lebat';
  return 'Ekstrem';
}

function getRainCategoryColor(intensity: number): string {
  if (intensity <= 20) return 'text-blue-400';
  if (intensity <= 50) return 'text-yellow-400';
  if (intensity <= 100) return 'text-orange-400';
  return 'text-red-400';
}

export function SimulationControls({
  rainIntensity,
  durationMin,
  edgeOverrides,
  onRainIntensityChange,
  onDurationChange,
  onRemoveOverride,
  onResetScenario,
  onRunSimulation,
  weather,
  weatherMode,
  weatherLoading,
  weatherError,
  onUseRealtimeWeather,
  onScenarioPreset,
  isLoading,
  validationIssues,
  onSelectValidationIssue,
}: SimulationControlsProps) {
  return (
    <div className="bg-slate-900 rounded-xl p-3 border border-slate-800 shadow-lg space-y-3">
      <h3 className="font-semibold text-sm text-slate-300">Kontrol Simulasi</h3>

      {/* Rain Intensity Slider */}
      <div className="space-y-2">
        <div className="space-y-2">
          <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide ${weatherMode === 'realtime' ? 'bg-sky-500/15 text-sky-300' : 'bg-slate-800 text-slate-400'}`}>
            {weatherMode === 'realtime' ? 'Mode Real-Time' : 'Mode Simulasi Manual'}
          </span>
          <button
            type="button"
            onClick={onUseRealtimeWeather}
            disabled={weatherLoading}
            className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/20 disabled:cursor-wait disabled:opacity-60"
          >
            {weatherLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CloudRain className="h-4 w-4" />}
            {weatherLoading ? 'Memuat cuaca...' : 'Gunakan Cuaca Real-Time'}
          </button>
        </div>
        {weatherError && <p role="alert" className="text-xs text-red-300">{weatherError}</p>}
        {weather && (
          <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-2.5 text-xs text-slate-300">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-white">{weather.condition_label}</span>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${weather.is_cached ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'}`}>{weather.is_cached ? 'Cache (5m)' : 'Live'}</span>
                <span className="text-sky-300">{weather.source}</span>
              </div>
            </div>
            <div className="mt-1 flex justify-between gap-2">
              <span>{weather.temperature_c.toFixed(1)}°C</span>
              <span>{weather.precipitation_mmh.toFixed(1)} mm/jam</span>
            </div>
            <div className="mt-1 flex justify-between gap-2 text-[10px] text-slate-500">
              <span>Diamati {new Date(weather.fetched_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
              <span>{weather.lat.toFixed(4)}, {weather.lng.toFixed(4)}</span>
            </div>
            {weather.precipitation_mmh === 0 && (
              <p className="mt-2 leading-relaxed text-sky-200">
                Saat ini tidak terdeteksi hujan di lokasi kajian. Geser slider secara manual untuk menguji skenario hujan.
              </p>
            )}
          </div>
        )}
        <div className="flex items-center justify-between">
          <label className="text-sm text-slate-400">Intensitas Hujan</label>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-white">{rainIntensity}</span>
            <span className="text-xs text-slate-400">mm/jam</span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full bg-slate-800 ${getRainCategoryColor(rainIntensity)}`}>
              {getRainCategory(rainIntensity)}
            </span>
          </div>
        </div>
        <input
          type="range"
          min="0"
          max="150"
          value={rainIntensity}
          onChange={(e) => onRainIntensityChange(Number(e.target.value))}
          className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
        />
        <div className="flex justify-between text-xs text-slate-500">
          <span>0</span>
          <span>75</span>
          <span>150</span>
        </div>
      </div>

      <div className="space-y-2 border-t border-slate-800 pt-3">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Skenario Cepat</h4>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onScenarioPreset('normal')}
            disabled={isLoading}
            className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-500/50 hover:bg-slate-700 disabled:opacity-50"
          >
            Hujan Normal · 40
          </button>
          <button
            type="button"
            onClick={() => onScenarioPreset('extreme')}
            disabled={isLoading}
            className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-orange-500/50 hover:bg-slate-700 disabled:opacity-50"
          >
            Hujan Ekstrem · 120
          </button>
          <button
            type="button"
            onClick={() => onScenarioPreset('critical')}
            disabled={isLoading}
            className="col-span-2 rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-2 text-xs font-semibold text-red-200 transition-colors hover:bg-red-500/20 disabled:opacity-50"
          >
            Sumbatan Kritis · Jalankan Simulasi
          </button>
        </div>
      </div>

      {/* Duration Buttons */}
      <div className="space-y-2">
        <label className="text-sm text-slate-400 block">Durasi Simulasi</label>
        <div className="flex gap-2">
          {[30, 60, 120].map((duration) => (
            <button
              key={duration}
              onClick={() => onDurationChange(duration)}
              className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all ${
                durationMin === duration
                  ? 'bg-emerald-600 text-white shadow-lg'
                  : 'bg-slate-800 text-slate-300 border border-slate-700 hover:border-slate-600'
              }`}
            >
              {duration}m
            </button>
          ))}
        </div>
      </div>

      {/* Active Overrides */}
      {Object.keys(edgeOverrides).length > 0 && (
        <div className="space-y-2">
          <label className="text-sm text-slate-400 block">Sumbatan Aktif</label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(edgeOverrides).map(([edgeId, multiplier]) => (
              <div
                key={edgeId}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg group hover:border-slate-600 transition-colors"
              >
                <span className="text-xs font-medium text-slate-300">
                  {edgeId} • {Math.round(multiplier * 100)}%
                </span>
                <button
                  onClick={() => onRemoveOverride(edgeId)}
                  className="ml-1 p-0.5 hover:bg-slate-700 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Hapus sumbatan"
                >
                  <X className="w-3 h-3 text-slate-400 hover:text-white" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2 pt-2">
        <GraphValidationNotice issues={validationIssues} onSelectIssue={onSelectValidationIssue} />
        <div className="flex gap-2">
          <button
            onClick={onRunSimulation}
            disabled={isLoading || validationIssues.some((issue) => issue.severity === 'error')}
            className="flex-1 py-2.5 px-4 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 disabled:bg-slate-700 disabled:text-slate-500 transition-all shadow-lg disabled:shadow-none"
          >
            {isLoading ? 'Memproses...' : 'Jalankan Simulasi'}
          </button>
          <button
            onClick={onResetScenario}
            disabled={isLoading}
            className="flex-1 py-2.5 px-4 bg-slate-800 text-slate-300 font-medium rounded-lg border border-slate-700 hover:border-slate-600 disabled:opacity-50 transition-all"
          >
            Reset Skenario
          </button>
        </div>
      </div>
    </div>
  );
}

interface SidebarProps {
  network: Network | null;
  activeLocationName: string | null;
  rainIntensity: number;
  durationMin: number;
  edgeOverrides: Record<string, number>;
  onRainIntensityChange: (value: number) => void;
  onDurationChange: (value: number) => void;
  onRemoveOverride: (edgeId: string) => void;
  onResetScenario: () => void;
  onRunSimulation: () => void;
  weather: WeatherCurrentResponse | null;
  weatherMode: 'realtime' | 'manual';
  weatherLoading: boolean;
  weatherError: string | null;
  onUseRealtimeWeather: () => void;
  onScenarioPreset: (preset: 'normal' | 'extreme' | 'critical') => void;
  isLoading: boolean;
  validationIssues: GraphValidationIssue[];
  onSelectValidationIssue: (issue: GraphValidationIssue) => void;
}

export function Sidebar({
  network,
  activeLocationName,
  rainIntensity,
  durationMin,
  edgeOverrides,
  onRainIntensityChange,
  onDurationChange,
  onRemoveOverride,
  onResetScenario,
  onRunSimulation,
  weather,
  weatherMode,
  weatherLoading,
  weatherError,
  onUseRealtimeWeather,
  onScenarioPreset,
  isLoading,
  validationIssues,
  onSelectValidationIssue,
}: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  if (isCollapsed) {
    return (
      <div className="w-12 bg-slate-950 border-r border-slate-800 flex flex-col items-center py-4 shadow-xl">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
          title="Buka sidebar"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-80 bg-slate-950 border-r border-slate-800 flex flex-col shadow-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
        <h2 className="font-semibold text-white text-base">Info Jaringan</h2>
        <button
          onClick={() => setIsCollapsed(true)}
          className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
          title="Tutup sidebar"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {network ? (
          <>
            {/* Network Stats Card */}
            <div className="bg-slate-900 rounded-xl p-3 border border-slate-800 shadow-lg">
              <h3 className="font-semibold text-sm text-slate-300 mb-2">Ringkasan Area</h3>
              {activeLocationName && <div className="mb-3 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300">Lokasi Peta: {activeLocationName}</div>}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
                  <div className="text-xs text-slate-400 mb-1">Total Titik</div>
                  <div className="text-2xl font-bold text-white">{network.nodes.length}</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
                  <div className="text-xs text-slate-400 mb-1">Total Saluran</div>
                  <div className="text-2xl font-bold text-white">{network.edges.length}</div>
                </div>
              </div>
            </div>

            {/* Simulation Controls */}
            <SimulationControls
              rainIntensity={rainIntensity}
              durationMin={durationMin}
              edgeOverrides={edgeOverrides}
              onRainIntensityChange={onRainIntensityChange}
              onDurationChange={onDurationChange}
              onRemoveOverride={onRemoveOverride}
              onResetScenario={onResetScenario}
              onRunSimulation={onRunSimulation}
              weather={weather}
              weatherMode={weatherMode}
              weatherLoading={weatherLoading}
              weatherError={weatherError}
              onUseRealtimeWeather={onUseRealtimeWeather}
              onScenarioPreset={onScenarioPreset}
              isLoading={isLoading}
              validationIssues={validationIssues}
              onSelectValidationIssue={onSelectValidationIssue}
            />

            {/* Node Legend Card */}
            <div className="bg-slate-900 rounded-xl p-3 border border-slate-800 shadow-lg">
              <h3 className="font-semibold text-sm text-slate-300 mb-2">Legenda Titik</h3>
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-blue-400 flex-shrink-0"></div>
                  <span className="text-sm text-slate-300 min-w-0">Titik Masuk</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full bg-indigo-500 border-2 border-indigo-400 flex-shrink-0"></div>
                  <span className="text-sm text-slate-300 min-w-0">Persimpangan</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full bg-red-600 border-2 border-red-500 flex-shrink-0"></div>
                  <span className="text-sm text-slate-300 min-w-0">Muara</span>
                </div>
              </div>
            </div>

            {/* Edge Status Legend Card */}
            <div className="bg-slate-900 rounded-xl p-3 border border-slate-800 shadow-lg">
              <h3 className="font-semibold text-sm text-slate-300 mb-2">Status Saluran</h3>
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-1 bg-slate-400 flex-shrink-0" style={{ borderStyle: 'dashed', borderWidth: '1px', borderColor: '#94a3b8' }}></div>
                  <span className="text-sm text-slate-300 min-w-0">Belum Simulasi</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-1 bg-green-500 flex-shrink-0 rounded-full"></div>
                  <span className="text-sm text-slate-300 min-w-0">Aman (&lt;75%)</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-1 bg-yellow-500 flex-shrink-0 rounded-full"></div>
                  <span className="text-sm text-slate-300 min-w-0">Waspada (75-100%)</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-1 bg-red-500 flex-shrink-0 rounded-full"></div>
                  <span className="text-sm text-slate-300 min-w-0">Meluap (&gt;100%)</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center text-sm text-slate-500 py-8">
            Memuat jaringan...
          </div>
        )}
      </div>
    </div>
  );
}
