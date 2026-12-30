import { Network, NetworkSummary } from '../types/drainage';
import { Wifi, WifiOff } from 'lucide-react';

interface TopBarProps {
  network: Network | null;
  isBackendOnline: boolean;
  networks: NetworkSummary[];
  isNetworkLoading: boolean;
  onNetworkChange: (networkId: string) => void;
}

export function TopBar({ network, isBackendOnline, networks, isNetworkLoading, onNetworkChange }: TopBarProps) {
  const hasCurrentNetwork = !!network && networks.some((item) => item.id === network.id);
  return (
    <div className="h-14 bg-slate-950 text-white shadow-lg flex items-center px-5 justify-between border-b border-slate-800">
      <div className="flex items-center gap-3">
        <div className="text-lg font-semibold tracking-tight">Urban Drainage Flow Graph</div>
      </div>

      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5">
          <span className="hidden text-xs text-slate-400 sm:inline">Pilih Wilayah</span>
          <select
            aria-label="Pilih Wilayah"
            value={network?.id ?? ''}
            disabled={isNetworkLoading || !network}
            onChange={(event) => onNetworkChange(event.target.value)}
            className="min-w-48 max-w-64 bg-transparent text-sm font-medium text-slate-200 outline-none disabled:opacity-60"
          >
            {network && !hasCurrentNetwork && <option value={network.id}>Jaringan Lokal · {network.name}</option>}
            {networks.map((item) => <option key={item.id} value={item.id} className="bg-slate-900">{item.name}</option>)}
          </select>
        </label>

        {/* Backend Status Badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 rounded-lg border border-slate-800">
          {isBackendOnline ? (
            <>
              <div className="relative">
                <Wifi className="w-4 h-4 text-emerald-400" />
                <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              </div>
              <span className="text-sm font-medium text-emerald-400">Terhubung</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-red-400" />
              <span className="text-sm font-medium text-red-400">Terputus</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
