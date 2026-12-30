import { useEffect, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { LocationSearchResult, searchLocations } from '../services/api';

export interface ActiveLocation { name: string; lat: number; lng: number }

export function LocationSearch({ onSelect }: { onSelect: (location: ActiveLocation) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const value = query.trim();
    if (value.length < 2) { setResults([]); setLoading(false); setError(null); return; }
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      setError(null);
      try { setResults(await searchLocations(value, controller.signal)); }
      catch (err) {
        if (!controller.signal.aborted) {
          setResults([]);
          setError(err instanceof Error ? err.message : 'Pencarian lokasi gagal.');
        }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  const choose = (item: LocationSearchResult) => {
    const lat = Number(item.lat); const lng = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const place = item.address?.city || item.address?.town || item.address?.village || item.name;
    const region = item.address?.state || item.address?.county;
    const name = region && !place.toLowerCase().includes(region.toLowerCase()) ? `${place}, ${region}` : place;
    setQuery(name); setOpen(false); setResults([]); onSelect({ name, lat, lng });
  };

  return <div className="relative w-64 max-w-[calc(100vw-11rem)]">
    <label className="flex items-center gap-2 rounded-lg border border-slate-300/70 bg-white/95 px-3 py-2 shadow-lg backdrop-blur">
      <Search className="h-4 w-4 shrink-0 text-slate-500" />
      <input value={query} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }} placeholder="Cari kota atau lokasi..."
        aria-label="Cari kota atau lokasi" className="min-w-0 flex-1 bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-500" />
      {loading && <span className="text-[10px] text-slate-500">Mencari...</span>}
    </label>
    {open && (results.length > 0 || error || (query.trim().length >= 2 && !loading)) && <div className="absolute left-0 right-0 top-full z-[1200] mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
      {error ? <p role="alert" className="p-3 text-xs text-rose-700">{error}</p> : results.length === 0 ? <p className="p-3 text-xs text-slate-500">Lokasi tidak ditemukan</p> : results.map((item, index) => <button key={`${item.lat}-${item.lon}-${index}`} type="button" onClick={() => choose(item)} className="flex w-full items-start gap-2 border-b border-slate-100 p-2.5 text-left last:border-0 hover:bg-slate-50">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /><span className="min-w-0"><span className="block truncate text-xs font-semibold text-slate-800">{item.address?.city || item.address?.town || item.address?.village || item.name}</span><span className="block truncate text-[10px] text-slate-500">{item.address?.state || item.address?.county || item.display_name}</span></span>
      </button>)}
    </div>}
  </div>;
}
