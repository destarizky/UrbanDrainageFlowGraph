import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { DrainageMap } from './components/DrainageMap';
import { EditorToolbar, EditorTool } from './components/EditorToolbar';
import { EdgeControlPanel } from './components/EdgeControlPanel';
import { TimelineControl } from './components/TimelineControl';
import { SummaryPanel } from './components/SummaryPanel';
import { checkHealth, getCurrentWeather, getNetwork, getNetworks, runSimulation } from './services/api';
import { Edge, Network, NetworkSummary, Node, SimulationResponse, WeatherCurrentResponse } from './types/drainage';
import { AlertCircle } from 'lucide-react';
import { ActiveLocation, LocationSearch } from './components/LocationSearch';
import { getCurrentWeatherByCoords } from './services/api';
import { GraphValidationIssue, validateNetwork } from './utils/graphValidation';

function isNetworkData(value: unknown): value is Network {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Network>;
  return typeof candidate.id === 'string' && candidate.id.length > 0
    && typeof candidate.name === 'string'
    && Array.isArray(candidate.center) && candidate.center.length === 2 && candidate.center.every(Number.isFinite)
    && Number.isFinite(candidate.zoom)
    && Array.isArray(candidate.nodes) && candidate.nodes.every((node) => !!node && typeof node.id === 'string'
      && typeof node.name === 'string' && Number.isFinite(node.lat) && Number.isFinite(node.lng)
      && Number.isFinite(node.elevation) && ['inlet', 'junction', 'outlet'].includes(node.type)
      && Number.isFinite(node.catchment_area_ha))
    && Array.isArray(candidate.edges) && candidate.edges.every((edge) => !!edge && typeof edge.id === 'string'
      && typeof edge.source === 'string' && typeof edge.target === 'string'
      && Number.isFinite(edge.capacity_m3s) && Number.isFinite(edge.length_m)
      && Array.isArray(edge.coordinates) && edge.coordinates.length >= 2
      && edge.coordinates.every((point) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)));
}

function nextId(prefix: string, existingIds: string[]): string {
  const used = new Set(existingIds);
  let number = existingIds.reduce((max, id) => {
    const match = id.match(new RegExp(`^${prefix}(\\d+)$`));
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0) + 1;
  while (used.has(`${prefix}${number}`)) number += 1;
  return `${prefix}${number}`;
}

function App() {
  // Network state
  const [network, setNetwork] = useState<Network | null>(null);
  const [networkOptions, setNetworkOptions] = useState<NetworkSummary[]>([]);
  const [isNetworkLoading, setIsNetworkLoading] = useState(true);
  const [isCustomNetwork, setIsCustomNetwork] = useState(false);
  const [isBackendOnline, setIsBackendOnline] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Simulation state
  const [rainIntensity, setRainIntensity] = useState(60);
  const [durationMin, setDurationMin] = useState(60);
  const [edgeOverrides, setEdgeOverrides] = useState<Record<string, number>>({});
  const [simulationResult, setSimulationResult] = useState<SimulationResponse | null>(null);
  const [baselineResult, setBaselineResult] = useState<SimulationResponse | null>(null);
  const [reportContext, setReportContext] = useState<{
    rainIntensity: number;
    durationMin: number;
    edgeOverrides: Record<string, number>;
    weather: WeatherCurrentResponse | null;
    weatherMode: 'realtime' | 'manual';
    networkName: string;
    locationName: string | null;
  } | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [weather, setWeather] = useState<WeatherCurrentResponse | null>(null);
  const [weatherMode, setWeatherMode] = useState<'realtime' | 'manual'>('manual');
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [activeLocation, setActiveLocation] = useState<ActiveLocation | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([-7.2575, 112.7521]);
  const handleMapCenterChange = useCallback((center: [number, number]) => setMapCenter(center), []);

  // Timeline animation state
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 1x or 2x
  const [criticalEdgeId, setCriticalEdgeId] = useState<string | null>(null);
  const criticalEdgeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Edge control panel state
  const [selectedEdge, setSelectedEdge] = useState<{
    edgeId: string;
    source: string;
    target: string;
    capacity: number;
  } | null>(null);
  const [editorMode, setEditorMode] = useState(false);
  const [editorTool, setEditorTool] = useState<EditorTool>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [pendingEdgeSourceId, setPendingEdgeSourceId] = useState<string | null>(null);
  const [editorMessage, setEditorMessage] = useState<string | null>(null);
  const [validationFocus, setValidationFocus] = useState<GraphValidationIssue | null>(null);
  const validationIssues = useMemo(() => validateNetwork(network), [network]);
  const hasValidationErrors = validationIssues.some((issue) => issue.severity === 'error');

  // Initialize app
  useEffect(() => {
    const initializeApp = async () => {
      try {
        const healthy = await checkHealth();
        setIsBackendOnline(healthy);

        if (!healthy) {
          setError('Server backend belum berjalan. Jalankan server Go di port 8080.');
          setIsLoading(false);
          return;
        }

        const availableNetworks = await getNetworks();
        setNetworkOptions(availableNetworks);
        setIsNetworkLoading(false);
        const initialNetworkId = availableNetworks.find((item) => item.id === 'demo-area-1')?.id ?? availableNetworks[0]?.id;
        const networkData = initialNetworkId ? await getNetwork(initialNetworkId) : null;
        if (networkData) {
          setNetwork(networkData);
        } else {
          setError('Data jaringan gagal dimuat.');
        }
      } catch (err) {
        console.error('Initialization error:', err);
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungkan ke backend.');
      } finally {
        setIsNetworkLoading(false);
        setIsLoading(false);
      }
    };

    initializeApp();

    const healthCheckInterval = setInterval(async () => {
      const healthy = await checkHealth();
      setIsBackendOnline(healthy);
    }, 30000);

    return () => clearInterval(healthCheckInterval);
  }, []);

  // Timeline animation effect
  useEffect(() => {
    return () => {
      if (criticalEdgeTimeout.current) clearTimeout(criticalEdgeTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || !simulationResult) return;

    const lastStepIndex = simulationResult.timeline.length - 1;
    if (currentStepIndex >= lastStepIndex) {
      setIsPlaying(false);
      return;
    }

    const timer = setInterval(() => {
      const nextStepIndex = currentStepIndex + 1;
      setCurrentStepIndex(nextStepIndex);
      if (nextStepIndex >= lastStepIndex) setIsPlaying(false);
    }, playbackSpeed === 1 ? 1000 : 450);

    return () => clearInterval(timer);
  }, [isPlaying, simulationResult, playbackSpeed, currentStepIndex]);

  const runScenario = async (
    scenarioRain: number,
    scenarioOverrides: Record<string, number>,
    scenarioWeatherMode: 'realtime' | 'manual' = weatherMode,
  ) => {
    if (!network) return;
    if (hasValidationErrors) {
      setSimulationError('Perbaiki error pada Validasi Jaringan sebelum menjalankan simulasi.');
      return;
    }

    setIsSimulating(true);
    setSimulationError(null);
    setSimulationResult(null);
    setBaselineResult(null);
    setReportContext(null);
    setIsPlaying(false);

    try {
      const edgeOverridesArray = Object.entries(scenarioOverrides).map(([edgeId, multiplier]) => ({
        edge_id: edgeId,
        capacity_multiplier: multiplier,
      }));

      const request = {
        network_id: network.id,
        rain_intensity_mmh: scenarioRain,
        duration_min: durationMin,
        step_min: 5,
        ...(isCustomNetwork ? { custom_network: network } : {}),
      };
      let result: SimulationResponse;
      let baseline: SimulationResponse | null = null;
      if (edgeOverridesArray.length > 0) {
        [result, baseline] = await Promise.all([
          runSimulation({ ...request, edge_overrides: edgeOverridesArray }),
          runSimulation({ ...request, edge_overrides: [] }),
        ]);
      } else {
        result = await runSimulation({ ...request, edge_overrides: [] });
      }

      setSimulationResult(result);
      setBaselineResult(baseline);
      setReportContext({ rainIntensity: scenarioRain, durationMin, edgeOverrides: { ...scenarioOverrides }, weather, weatherMode: scenarioWeatherMode, networkName: network.name, locationName: activeLocation?.name ?? null });
      setCurrentStepIndex(0);
      setIsPlaying(false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Simulasi gagal';
      setSimulationError(errorMessage);
      console.error('Simulation error:', err);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleRunSimulation = () => runScenario(rainIntensity, edgeOverrides, weatherMode);

  const loadRealtimeWeather = async (networkId: string) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const currentWeather = await getCurrentWeather(networkId);
      const precipitation = Math.max(0, Math.min(150, currentWeather.precipitation_mmh));
      setWeather(currentWeather);
      setRainIntensity(precipitation);
      setWeatherMode('realtime');
    } catch (err) {
      setWeatherError(err instanceof Error ? err.message : 'Data cuaca gagal dimuat.');
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleUseRealtimeWeather = async () => {
    if (activeLocation) {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const currentWeather = await getCurrentWeatherByCoords(activeLocation.lat, activeLocation.lng);
        setWeather({ ...currentWeather, network_id: activeLocation.name });
        setRainIntensity(Math.max(0, Math.min(150, currentWeather.precipitation_mmh)));
        setWeatherMode('realtime');
      } catch (err) {
        setWeatherError(err instanceof Error ? err.message : 'Data cuaca gagal dimuat.');
      } finally { setWeatherLoading(false); }
      return;
    }
    if (network) await loadRealtimeWeather(network.id);
  };

  const handleManualRainChange = (value: number) => {
    setRainIntensity(value);
    setWeatherMode('manual');
  };

  const handleScenarioPreset = (preset: 'normal' | 'extreme' | 'critical') => {
    const scenarioRain = preset === 'normal' ? 40 : preset === 'extreme' ? 120 : 80;
    const scenarioOverrides: Record<string, number> = {};
    if (preset === 'critical' && network) {
      const nodeElevations = new Map(network.nodes.map((node) => [node.id, node.elevation]));
      network.edges
        .slice()
        .sort((a, b) => (nodeElevations.get(a.target) ?? Number.POSITIVE_INFINITY) - (nodeElevations.get(b.target) ?? Number.POSITIVE_INFINITY))
        .slice(0, Math.min(3, network.edges.length))
        .forEach((edge) => { scenarioOverrides[edge.id] = 0.2; });
    }

    setRainIntensity(scenarioRain);
    setEdgeOverrides(scenarioOverrides);
    setWeatherMode('manual');
    setSimulationError(null);
    if (preset === 'critical') {
      void runScenario(scenarioRain, scenarioOverrides, 'manual');
      return;
    }
    setSimulationResult(null);
    setBaselineResult(null);
    setReportContext(null);
    setCurrentStepIndex(0);
    setIsPlaying(false);
  };

  const handleResetScenario = () => {
    setEdgeOverrides({});
    setSimulationResult(null);
    setBaselineResult(null);
    setReportContext(null);
    setCurrentStepIndex(0);
    setSimulationError(null);
    setIsPlaying(false);
    setCriticalEdgeId(null);
  };

  const clearSimulationResults = () => {
    setSimulationResult(null);
    setBaselineResult(null);
    setReportContext(null);
    setCurrentStepIndex(0);
    setIsPlaying(false);
    setCriticalEdgeId(null);
  };

  const handleNetworkChange = async (networkId: string) => {
    if (isSimulating) return;
    const nextNetwork = await getNetwork(networkId);
    if (!nextNetwork) {
      setSimulationError('Data wilayah gagal dimuat.');
      return;
    }
    setNetwork(nextNetwork);
    setActiveLocation(null);
    setIsCustomNetwork(false);
    setEdgeOverrides({});
    clearSimulationResults();
    setSelectedEdge(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setPendingEdgeSourceId(null);
    setEditorMode(false);
    setEditorTool(null);
    setEditorMessage(null);
    setSimulationError(null);
    if (weatherMode === 'realtime') await loadRealtimeWeather(networkId);
    else {
      setWeather(null);
      setWeatherError(null);
    }
  };

  const handleGenerateExample = () => {
    if (!network) return;
    const [lat, lng] = mapCenter;
    const points: Array<{ id: string; name: string; dLat: number; dLng: number; elevation: number; type: Node['type']; area: number }> = [
      { id: 'N1', name: 'Inlet 1', dLat: 0.0020, dLng: -0.0020, elevation: 30, type: 'inlet', area: 1.5 },
      { id: 'N2', name: 'Inlet 2', dLat: 0.0022, dLng: 0, elevation: 30, type: 'inlet', area: 1.5 },
      { id: 'N3', name: 'Inlet 3', dLat: 0.0020, dLng: 0.0020, elevation: 30, type: 'inlet', area: 1.5 },
      { id: 'N4', name: 'Junction 1', dLat: 0.0008, dLng: -0.0018, elevation: 20, type: 'junction', area: 0 },
      { id: 'N5', name: 'Junction 2', dLat: 0.0008, dLng: -0.0006, elevation: 20, type: 'junction', area: 0 },
      { id: 'N6', name: 'Junction 3', dLat: 0.0008, dLng: 0.0008, elevation: 20, type: 'junction', area: 0 },
      { id: 'N7', name: 'Junction 4', dLat: -0.0005, dLng: 0, elevation: 10, type: 'junction', area: 0 },
      { id: 'N8', name: 'Outlet', dLat: -0.0020, dLng: 0, elevation: 0, type: 'outlet', area: 0 },
    ];
    const nodes: Node[] = points.map((point) => ({ id: point.id, name: point.name, lat: lat + point.dLat, lng: lng + point.dLng, elevation: point.elevation, type: point.type, catchment_area_ha: point.area }));
    const links: Array<[string, string]> = [['N1','N4'],['N1','N5'],['N2','N5'],['N2','N6'],['N3','N6'],['N4','N7'],['N5','N7'],['N6','N7'],['N7','N8']];
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const edges: Edge[] = links.map(([source, target], index) => {
      const a = byId.get(source)!; const b = byId.get(target)!;
      return { id: `E${index + 1}`, source, target, capacity_m3s: 2.5 + (index % 4) * 0.5, length_m: Math.round(Math.hypot((b.lat - a.lat) * 111_000, (b.lng - a.lng) * 111_000 * Math.cos(a.lat * Math.PI / 180))), coordinates: [[a.lat, a.lng], [b.lat, b.lng]] };
    });
    const custom: Network = { id: `contoh-${Date.now()}`, name: `Jaringan Contoh · ${activeLocation?.name ?? network.name}`, center: mapCenter, zoom: 14, nodes, edges };
    setNetwork(custom); setIsCustomNetwork(true); setEdgeOverrides({}); clearSimulationResults();
    setSelectedEdge(null); setSelectedNodeId(null); setSelectedEdgeId(null); setPendingEdgeSourceId(null);
    setEditorMessage('Jaringan contoh 8 titik dan 9 saluran dibuat di tengah peta.');
  };

  const handleEditorMapClick = (lat: number, lng: number) => {
    if (!network || !editorTool || editorTool === 'edge') return;
    const elevations = network.nodes.map((node) => node.elevation);
    const maxElevation = elevations.length ? Math.max(...elevations) : 10;
    const minElevation = elevations.length ? Math.min(...elevations) : 0;
    const inletFloor = network.nodes.filter((item) => item.type === 'inlet').reduce((lowest, item) => Math.min(lowest, item.elevation), Number.POSITIVE_INFINITY);
    const node: Node = {
      id: nextId('N', network.nodes.map((item) => item.id)),
      name: `${editorTool === 'inlet' ? 'Inlet' : editorTool === 'outlet' ? 'Outlet' : 'Junction'} baru`,
      lat,
      lng,
      elevation: editorTool === 'inlet' ? maxElevation + 1 : editorTool === 'outlet' ? minElevation - 1 : Number.isFinite(inletFloor) ? inletFloor - 1 : maxElevation - 1,
      type: editorTool,
      catchment_area_ha: editorTool === 'inlet' ? 1.5 : 0,
    };
    setNetwork({ ...network, nodes: [...network.nodes, node] });
    setIsCustomNetwork(true);
    clearSimulationResults();
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
    setPendingEdgeSourceId(null);
    setEditorMessage(`${node.name} ditambahkan.`);
  };

  const handleEditorNodeClick = (nodeId: string) => {
    if (!network) return;
    if (editorTool !== 'edge') {
      setSelectedNodeId(nodeId);
      setSelectedEdgeId(null);
      return;
    }
    if (!pendingEdgeSourceId) {
      setPendingEdgeSourceId(nodeId);
      setSelectedNodeId(nodeId);
      setSelectedEdgeId(null);
      setEditorMessage('Node sumber dipilih. Sekarang pilih node tujuan.');
      return;
    }
    if (pendingEdgeSourceId === nodeId) return;
    const source = network.nodes.find((node) => node.id === pendingEdgeSourceId);
    const target = network.nodes.find((node) => node.id === nodeId);
    if (!source || !target) return;
    if (network.edges.some((edge) => edge.source === source.id && edge.target === target.id)) {
      setEditorMessage('Saluran dari sumber ke tujuan itu sudah ada.');
      setPendingEdgeSourceId(null);
      return;
    }
    const edge: Edge = {
      id: nextId('E', network.edges.map((item) => item.id)),
      source: source.id,
      target: target.id,
      capacity_m3s: 2.5,
      length_m: Math.round(Math.hypot((target.lat - source.lat) * 111_000, (target.lng - source.lng) * 111_000 * Math.cos(source.lat * Math.PI / 180))),
      coordinates: [[source.lat, source.lng], [target.lat, target.lng]],
    };
    setNetwork({ ...network, edges: [...network.edges, edge] });
    setIsCustomNetwork(true);
    clearSimulationResults();
    setPendingEdgeSourceId(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(edge.id);
    setEditorMessage(`${edge.id} berhasil dibuat dengan kapasitas 2,5 m³/s.`);
  };

  const handleDeleteSelected = () => {
    if (!network) return;
    if (selectedNodeId) {
      const deletedEdgeIds = network.edges
        .filter((edge) => edge.source === selectedNodeId || edge.target === selectedNodeId)
        .map((edge) => edge.id);
      setNetwork({
        ...network,
        nodes: network.nodes.filter((node) => node.id !== selectedNodeId),
        edges: network.edges.filter((edge) => edge.source !== selectedNodeId && edge.target !== selectedNodeId),
      });
      setEdgeOverrides((current) => Object.fromEntries(Object.entries(current).filter(([edgeId]) => !deletedEdgeIds.includes(edgeId))));
      setSelectedNodeId(null);
    } else if (selectedEdgeId) {
      setNetwork({ ...network, edges: network.edges.filter((edge) => edge.id !== selectedEdgeId) });
      setEdgeOverrides((current) => {
        const next = { ...current };
        delete next[selectedEdgeId];
        return next;
      });
      setSelectedEdgeId(null);
    }
    setIsCustomNetwork(true);
    setPendingEdgeSourceId(null);
    setEditorMessage('Elemen terpilih dihapus.');
    clearSimulationResults();
  };

  const handleClearCanvas = () => {
    if (!network) return;
    setNetwork({ ...network, nodes: [], edges: [] });
    setEdgeOverrides({});
    setIsCustomNetwork(true);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setPendingEdgeSourceId(null);
    setEditorMessage('Kanvas kosong. Tambahkan node untuk mulai menggambar.');
    clearSimulationResults();
  };

  const handleExportNetwork = () => {
    if (!network) return;
    const json = JSON.stringify({ id: network.id, name: network.name, center: network.center, zoom: network.zoom, nodes: network.nodes, edges: network.edges }, null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${network.id || 'jaringan-kustom'}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setEditorMessage('Jaringan diekspor ke JSON.');
  };

  const handleImportNetwork = async (file: File) => {
    try {
      const imported: unknown = JSON.parse(await file.text());
      if (!isNetworkData(imported)) throw new Error('JSON harus memiliki id, name, center, zoom, nodes, dan edges yang valid.');
      setNetwork(imported);
      setIsCustomNetwork(true);
      setEdgeOverrides({});
      clearSimulationResults();
      setSelectedEdge(null);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setPendingEdgeSourceId(null);
      setWeather(null);
      setWeatherMode('manual');
      setEditorMessage(`Jaringan ${imported.name} berhasil diimpor.`);
    } catch (err) {
      setEditorMessage(err instanceof Error ? err.message : 'File JSON gagal dibaca.');
    }
  };

  const handleToggleEditor = (enabled: boolean) => {
    setEditorMode(enabled);
    setEditorTool(null);
    setPendingEdgeSourceId(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setSelectedEdge(null);
    setEditorMessage(enabled ? 'Pilih tool, lalu gunakan peta untuk mengedit jaringan.' : null);
  };

  const handleEdgeOverrideChange = (edgeId: string, multiplier: number) => {
    if (multiplier === 1.0) {
      const newOverrides = { ...edgeOverrides };
      delete newOverrides[edgeId];
      setEdgeOverrides(newOverrides);
    } else {
      setEdgeOverrides({
        ...edgeOverrides,
        [edgeId]: multiplier,
      });
    }
  };

  const handleRemoveOverride = (edgeId: string) => {
    const newOverrides = { ...edgeOverrides };
    delete newOverrides[edgeId];
    setEdgeOverrides(newOverrides);
  };

  const handlePlayTimeline = () => {
    if (simulationResult && currentStepIndex >= simulationResult.timeline.length - 1) {
      setCurrentStepIndex(0);
    }
    setIsPlaying(true);
  };

  const handlePauseTimeline = () => {
    setIsPlaying(false);
  };

  const handleResetTimeline = () => {
    setCurrentStepIndex(0);
    setIsPlaying(false);
  };

  const handleStepChange = (step: number) => {
    setCurrentStepIndex(step);
    setIsPlaying(false);
  };

  const handleFocusCriticalEdge = () => {
    if (simulationResult?.summary.most_critical_edge_id) {
      setCriticalEdgeId(simulationResult.summary.most_critical_edge_id);
      if (criticalEdgeTimeout.current) clearTimeout(criticalEdgeTimeout.current);
      criticalEdgeTimeout.current = setTimeout(() => {
        setCriticalEdgeId(null);
      }, 3000);
    }
  };

  const handleSelectValidationIssue = (issue: GraphValidationIssue) => {
    setValidationFocus(issue);
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mx-auto"></div>
          <div className="text-slate-300 font-medium">Memuat aplikasi...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex flex-col bg-slate-950">
        <TopBar network={null} isBackendOnline={isBackendOnline} networks={networkOptions} isNetworkLoading={isNetworkLoading || isSimulating} onNetworkChange={handleNetworkChange} />
        <div className="flex-1 flex items-center justify-center">
          <div className="max-w-md text-center space-y-6 p-8">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto" />
            <h2 className="text-2xl font-semibold text-white">Kesalahan Koneksi</h2>
            <p className="text-slate-400 leading-relaxed">{error}</p>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-left space-y-2">
              <div className="font-semibold text-emerald-400 mb-3">Untuk memulai backend:</div>
              <code className="text-slate-300 block text-sm font-mono">cd backend</code>
              <code className="text-slate-300 block text-sm font-mono">go run ./cmd/api</code>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 px-6 py-3 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-colors shadow-lg"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-950">
      <TopBar network={network} isBackendOnline={isBackendOnline} networks={networkOptions} isNetworkLoading={isNetworkLoading || isSimulating} onNetworkChange={handleNetworkChange} />
      <div className="flex-1 flex overflow-hidden min-h-0">
        <Sidebar
          network={network}
          activeLocationName={activeLocation?.name ?? null}
          rainIntensity={rainIntensity}
          weather={weather}
          weatherMode={weatherMode}
          weatherLoading={weatherLoading}
          weatherError={weatherError}
          onUseRealtimeWeather={handleUseRealtimeWeather}
          onScenarioPreset={handleScenarioPreset}
          validationIssues={validationIssues}
          onSelectValidationIssue={handleSelectValidationIssue}
          durationMin={durationMin}
          edgeOverrides={edgeOverrides}
          onRainIntensityChange={handleManualRainChange}
          onDurationChange={setDurationMin}
          onRemoveOverride={handleRemoveOverride}
          onResetScenario={handleResetScenario}
          onRunSimulation={handleRunSimulation}
          isLoading={isSimulating}
        />
        <div className="flex-1 h-full overflow-hidden relative">
          <DrainageMap
            network={network}
            edgeOverrides={edgeOverrides}
            simulationResult={simulationResult}
            currentStepIndex={currentStepIndex}
            criticalEdgeId={criticalEdgeId}
            isPlaying={isPlaying}
            editorMode={editorMode}
            editorTool={editorTool}
            selectedNodeId={selectedNodeId}
            selectedEdgeId={selectedEdgeId}
            onEdgeClick={(edgeId, source, target, capacity) => {
              setSelectedEdgeId(null);
              setSelectedEdge({ edgeId, source, target, capacity });
            }}
            onEditorMapClick={handleEditorMapClick}
            onEditorNodeClick={handleEditorNodeClick}
            onEditorEdgeClick={(edgeId) => {
              setSelectedNodeId(null);
              setSelectedEdgeId(edgeId);
              setSelectedEdge(null);
            }}
            activeLocation={activeLocation}
            validationFocus={validationFocus}
            onMapCenterChange={handleMapCenterChange}
          />
          <div className="pointer-events-none absolute inset-x-3 top-3 z-[1100] flex flex-wrap items-start justify-between gap-2 sm:inset-x-4 sm:top-4 sm:gap-3">
            <div className="pointer-events-auto min-w-0 max-w-full">
              <EditorToolbar
                editorMode={editorMode}
                tool={editorTool}
                selectedLabel={selectedNodeId ? `Node ${selectedNodeId}` : selectedEdgeId ? `Edge ${selectedEdgeId}` : null}
                message={editorMessage}
                onToggleMode={handleToggleEditor}
                onToolChange={(tool) => { setEditorTool(tool); setPendingEdgeSourceId(null); setEditorMessage(null); }}
                onDeleteSelected={handleDeleteSelected}
                onClear={handleClearCanvas}
                onExport={handleExportNetwork}
                onImport={handleImportNetwork}
                onGenerateExample={handleGenerateExample}
                validationIssues={validationIssues}
                onSelectValidationIssue={handleSelectValidationIssue}
              />
            </div>
            <div className="pointer-events-auto ml-auto max-w-full">
              <LocationSearch onSelect={setActiveLocation} />
            </div>
          </div>

          {/* Simulation Error Toast */}
          {simulationError && (
            <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-40 max-w-sm">
              <div className="bg-red-900 border border-red-700 rounded-lg p-4 text-sm text-red-100 shadow-lg">
                <div className="font-semibold mb-1">Kesalahan Simulasi</div>
                <div>{simulationError}</div>
              </div>
            </div>
          )}

          {/* Summary Panel */}
          {simulationResult && (
            <SummaryPanel
              result={simulationResult}
              network={network!}
              onFocusCriticalEdge={handleFocusCriticalEdge}
              baselineResult={baselineResult}
              reportContext={reportContext}
              timeline={simulationResult.timeline}
              currentStepIndex={currentStepIndex}
            />
          )}

          {/* Timeline Control */}
          {simulationResult && (
            <TimelineControl
              currentStepIndex={currentStepIndex}
              timeline={simulationResult.timeline}
              isPlaying={isPlaying}
              playbackSpeed={playbackSpeed}
              onPlay={handlePlayTimeline}
              onPause={handlePauseTimeline}
              onReset={handleResetTimeline}
              onStepChange={handleStepChange}
              onSpeedChange={setPlaybackSpeed}
            />
          )}

          {/* Edge Control Panel */}
          {selectedEdge && (
            <EdgeControlPanel
              edgeId={selectedEdge.edgeId}
              source={selectedEdge.source}
              target={selectedEdge.target}
              capacity={selectedEdge.capacity}
              currentMultiplier={edgeOverrides[selectedEdge.edgeId] || 1.0}
              onMultiplierChange={(multiplier) => {
                handleEdgeOverrideChange(selectedEdge.edgeId, multiplier);
              }}
              onClose={() => setSelectedEdge(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
