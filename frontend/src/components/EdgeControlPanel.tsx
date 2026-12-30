import { X } from 'lucide-react';

interface EdgeControlPanelProps {
  edgeId: string;
  source: string;
  target: string;
  capacity: number;
  currentMultiplier: number;
  onMultiplierChange: (multiplier: number) => void;
  onClose: () => void;
}

export function EdgeControlPanel({
  edgeId,
  source,
  target,
  capacity,
  currentMultiplier,
  onMultiplierChange,
  onClose,
}: EdgeControlPanelProps) {
  const percentage = Math.round(currentMultiplier * 100);
  const effectiveCapacity = (capacity * currentMultiplier).toFixed(2);

  const handlePreset = (multiplier: number) => {
    onMultiplierChange(multiplier);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-5 space-y-4 animate-in fade-in slide-in-from-right-4 duration-200">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-white text-sm">{edgeId}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {source} → {target}
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Capacity Info */}
      <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700 space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-slate-400">Kapasitas Normal</span>
          <span className="text-slate-300 font-medium">{capacity.toFixed(2)} m³/s</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-slate-400">Kapasitas Efektif</span>
          <span className="text-slate-300 font-medium">{effectiveCapacity} m³/s</span>
        </div>
      </div>

      {/* Capacity Factor Slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm text-slate-400">Faktor Kapasitas</label>
          <div className="text-lg font-bold text-emerald-400">{percentage}%</div>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={percentage}
          onChange={(e) => onMultiplierChange(Number(e.target.value) / 100)}
          className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
        />
        <div className="flex justify-between text-xs text-slate-500">
          <span>0% (Tutup)</span>
          <span>50%</span>
          <span>100% (Normal)</span>
        </div>
      </div>

      {/* Preset Buttons */}
      <div className="space-y-2">
        <label className="text-sm text-slate-400 block">Preset Cepat</label>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => handlePreset(1.0)}
            className={`py-2 px-3 rounded-lg font-medium text-xs transition-all ${
              percentage === 100
                ? 'bg-emerald-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 border border-slate-700 hover:border-slate-600'
            }`}
          >
            Normal (100%)
          </button>
          <button
            onClick={() => handlePreset(0.3)}
            className={`py-2 px-3 rounded-lg font-medium text-xs transition-all ${
              percentage === 30
                ? 'bg-yellow-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 border border-slate-700 hover:border-slate-600'
            }`}
          >
            Tersumbat (30%)
          </button>
          <button
            onClick={() => handlePreset(0.0)}
            className={`py-2 px-3 rounded-lg font-medium text-xs transition-all ${
              percentage === 0
                ? 'bg-red-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 border border-slate-700 hover:border-slate-600'
            }`}
          >
            Tutup (0%)
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="bg-slate-800/30 rounded-lg p-2.5 border border-slate-700/50">
        <p className="text-xs text-slate-400 leading-relaxed">
          Ubah faktor kapasitas untuk mensimulasikan saluran yang tersumbat atau tertutup. Klik tombol "Jalankan Simulasi" di sidebar untuk melihat hasilnya.
        </p>
      </div>
    </div>
  );
}
