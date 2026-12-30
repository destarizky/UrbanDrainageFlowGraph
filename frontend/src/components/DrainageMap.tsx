import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Popup, Tooltip, ZoomControl, useMap, useMapEvents } from 'react-leaflet';
import { Network, Edge, Node as DrainageNode, SimulationResponse } from '../types/drainage';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { EditorTool } from './EditorToolbar';
import L from 'leaflet';
import { ActiveLocation } from './LocationSearch';
import { GraphValidationIssue } from '../utils/graphValidation';

interface DrainageMapProps {
  network: Network | null;
  edgeOverrides: Record<string, number>;
  simulationResult: SimulationResponse | null;
  currentStepIndex: number;
  criticalEdgeId: string | null;
  isPlaying: boolean;
  editorMode: boolean;
  editorTool: EditorTool;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onEdgeClick: (edgeId: string, source: string, target: string, capacity: number) => void;
  onEditorMapClick: (lat: number, lng: number) => void;
  onEditorNodeClick: (nodeId: string) => void;
  onEditorEdgeClick: (edgeId: string) => void;
  activeLocation: ActiveLocation | null;
  validationFocus: GraphValidationIssue | null;
  onMapCenterChange: (center: [number, number]) => void;
}

// Component to fix map size after mount
function MapSizeFix() {
  const map = useMap();
  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize();
    }, 100);
  }, [map]);
  return null;
}

// Component to handle zoom to critical edge
function CriticalEdgeZoom({ edgeId, edgeCoordinates }: { edgeId: string | null; edgeCoordinates: [number, number][] | null }) {
  const map = useMap();

  useEffect(() => {
    if (edgeId && edgeCoordinates && edgeCoordinates.length > 0) {
      const bounds = L.latLngBounds(edgeCoordinates.map(([lat, lng]) => [lat, lng]));
      map.flyToBounds(bounds, { padding: [100, 100], maxZoom: 17, duration: 1 });
    }
  }, [edgeId, edgeCoordinates, map]);

  return null;
}

function ResetMapView({ network, resetToken }: { network: Network; resetToken: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(network.center, network.zoom, { duration: 0.8 });
  }, [map, network.id, network.center[0], network.center[1], network.zoom, resetToken]);
  return null;
}

function LocationMapView({ location }: { location: ActiveLocation | null }) {
  const map = useMap();
  useEffect(() => { if (location) map.flyTo([location.lat, location.lng], 14, { duration: 1.2 }); }, [location, map]);
  return null;
}

function MapCenterTracker({ onChange }: { onChange: (center: [number, number]) => void }) {
  const map = useMap();
  useMapEvents({ moveend() { const center = map.getCenter(); onChange([center.lat, center.lng]); } });
  useEffect(() => { const center = map.getCenter(); onChange([center.lat, center.lng]); }, [map, onChange]);
  return null;
}

function ValidationIssueZoom({ network, issue }: { network: Network; issue: GraphValidationIssue | null }) {
  const map = useMap();
  useEffect(() => {
    if (!issue) return;
    const nodeIds = new Set(issue.nodeIds);
    const edgeIds = new Set(issue.edgeIds);
    const points: L.LatLngExpression[] = [
      ...network.nodes.filter((node) => nodeIds.has(node.id)).map((node) => [node.lat, node.lng] as L.LatLngTuple),
      ...network.edges.filter((edge) => edgeIds.has(edge.id)).flatMap((edge) => edge.coordinates.map(([lat, lng]) => [lat, lng] as L.LatLngTuple)),
    ];
    if (points.length === 1) map.flyTo(points[0] as L.LatLngExpression, 16, { duration: 0.8 });
    else if (points.length > 1) map.flyToBounds(L.latLngBounds(points), { padding: [80, 80], maxZoom: 16, duration: 0.8 });
  }, [issue, map, network]);
  return null;
}

function EditorMapClick({ enabled, tool, onMapClick }: { enabled: boolean; tool: EditorTool; onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      if (enabled && tool && tool !== 'edge') onMapClick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export function DrainageMap({
  network,
  edgeOverrides,
  simulationResult,
  currentStepIndex,
  criticalEdgeId,
  isPlaying,
  editorMode,
  editorTool,
  selectedNodeId,
  selectedEdgeId,
  onEdgeClick,
  onEditorMapClick,
  onEditorNodeClick,
  onEditorEdgeClick,
  activeLocation,
  onMapCenterChange,
  validationFocus,
}: DrainageMapProps) {
  const [mapTheme, setMapTheme] = useState<'light' | 'dark'>('light');
  const [resetToken, setResetToken] = useState(0);
  if (!network) {
    return (
      <div className="flex items-center justify-center h-full bg-slate-100">
        <div className="text-slate-600 text-lg">Memuat peta...</div>
      </div>
    );
  }

  const getNodeColor = (type: string): string => {
    switch (type) {
      case 'inlet':
        return '#3b82f6'; // Blue
      case 'outlet':
        return '#dc2626'; // Red
      case 'junction':
      default:
        return '#6366f1'; // Indigo
    }
  };

  const getEdgeColor = (edgeId: string): string => {
    // If we have simulation results, use status-based coloring
    if (simulationResult && simulationResult.timeline.length > currentStepIndex) {
      const step = simulationResult.timeline[currentStepIndex];
      if (step.edges && step.edges[edgeId]) {
        const status = step.edges[edgeId].status;
        if (status === 'overflow') return '#ef4444'; // Red
        if (status === 'warning') return '#f59e0b'; // Yellow
        if (status === 'safe') return '#22c55e'; // Green
      }
    }

    // Default gray dashed for unprocessed edges
    return '#94a3b8';
  };

  const getEdgeDashArray = (edgeId: string): string => {
    // If edge is overridden but not simulated yet, show a more visible dashed pattern
    if (edgeOverrides[edgeId] && (!simulationResult || simulationResult.timeline.length === 0)) {
      return '4, 4';
    }
    // Default dashed for not simulated
    if (!simulationResult || simulationResult.timeline.length === 0) {
      return '8, 4';
    }
    // Solid for simulated edges
    return '';
  };

  const getEdgeWeight = (edgeId: string): number => {
    // Highlight critical edge
    if (criticalEdgeId === edgeId) return 6;
    // Make overridden edges slightly thicker
    if (edgeOverrides[edgeId]) return 4;
    // Check if edge is overflowing in current step
    if (simulationResult && simulationResult.timeline.length > currentStepIndex) {
      const step = simulationResult.timeline[currentStepIndex];
      if (step.edges && step.edges[edgeId]?.status === 'overflow') {
        return 5; // Make overflow edges thicker for visibility
      }
    }
    // Default weight
    return 3;
  };

  const renderNodes = () => {
    return network.nodes.map((node: DrainageNode) => {
      const isSelected = selectedNodeId === node.id;
      const nodeIssue = validationFocus?.nodeIds.includes(node.id) ? validationFocus : null;
      const issueColor = nodeIssue?.severity === 'error' ? '#ef4444' : '#f59e0b';
      return (
        <CircleMarker
          key={node.id}
          center={[node.lat, node.lng]}
          radius={nodeIssue ? 11 : isSelected ? 9 : 6}
          bubblingMouseEvents={false}
          pathOptions={{
            color: nodeIssue ? issueColor : isSelected ? '#fbbf24' : '#fff',
            fillColor: nodeIssue ? issueColor : getNodeColor(node.type),
            fillOpacity: 0.9,
            weight: nodeIssue ? 4 : isSelected ? 4 : 2,
          }}
          eventHandlers={{
            click: (event) => {
              if (editorMode) {
                L.DomEvent.stopPropagation(event.originalEvent);
                onEditorNodeClick(node.id);
              }
            },
          }}
        >
          <Tooltip direction="top" offset={[0, -10]} opacity={0.95}>
            <div className="text-xs font-semibold">{node.name}</div>
            {nodeIssue && <div className={nodeIssue.severity === 'error' ? 'text-red-600' : 'text-amber-600'}>{nodeIssue.message}</div>}
          </Tooltip>
          <Popup>
            <div className="text-xs space-y-1">
              <div className="font-bold text-sm">{node.name}</div>
              <div className="text-slate-600">ID: {node.id}</div>
              <div className="text-slate-600">Tipe: <span className="font-medium">{node.type === 'inlet' ? 'Masuk' : node.type === 'outlet' ? 'Keluar' : 'Persimpangan'}</span></div>
              <div className="text-slate-600">Elevasi: {node.elevation} m</div>
              <div className="text-slate-600">Tangkapan: {node.catchment_area_ha} ha</div>
            </div>
          </Popup>
        </CircleMarker>
      );
    });
  };

  const renderEdges = () => {
    return network.edges.map((edge: Edge) => {
      const edgeData = simulationResult?.timeline[currentStepIndex]?.edges[edge.id] ?? null;
      const isCritical = criticalEdgeId === edge.id;
      const isSelected = selectedEdgeId === edge.id;
      const edgeIssue = validationFocus?.edgeIds.includes(edge.id) ? validationFocus : null;
      const issueColor = edgeIssue?.severity === 'error' ? '#ef4444' : '#f59e0b';

      let tooltipContent: React.ReactNode;

      if (edgeData) {
        tooltipContent = (
          <div className="text-xs font-semibold space-y-0.5">
            <div>{edge.id}</div>
            <div className="text-slate-600">Aliran: {edgeData.flow_m3s.toFixed(2)} m³/s</div>
            <div className="text-slate-600">Kapasitas: {edgeData.effective_capacity_m3s.toFixed(2)} m³/s</div>
            <div className="text-slate-600">Utilisasi: {(edgeData.utilization * 100).toFixed(1)}%</div>
            {edgeData.overflow_m3s > 0 && (
              <div className="text-red-600">Meluap: {edgeData.overflow_m3s.toFixed(2)} m³/s</div>
            )}
            {edgeIssue && <div className={edgeIssue.severity === 'error' ? 'text-red-600' : 'text-amber-600'}>{edgeIssue.message}</div>}
          </div>
        );
      } else {
        tooltipContent = (
          <div className="text-xs font-semibold">{edge.id}{edgeIssue && <div className={edgeIssue.severity === 'error' ? 'text-red-600' : 'text-amber-600'}>{edgeIssue.message}</div>}</div>
        );
      }

      return (
        <Polyline
          key={edge.id}
          className={`drainage-edge${isPlaying ? ' flow-animated' : ''}${edgeData?.status === 'overflow' ? ' edge-overflow' : ''}`}
          positions={edge.coordinates.map(([lat, lng]) => [lat, lng] as L.LatLngExpression)}
          pathOptions={{
          color: edgeIssue ? issueColor : isSelected ? '#38bdf8' : isCritical ? '#fbbf24' : getEdgeColor(edge.id),
          weight: edgeIssue ? 7 : isSelected ? 7 : getEdgeWeight(edge.id),
          opacity: edgeIssue || isSelected || isCritical ? 1.0 : 0.7,
            dashArray: isPlaying ? '8 12' : getEdgeDashArray(edge.id),
            lineCap: 'round',
            lineJoin: 'round',
          }}
          eventHandlers={{
            click: () => {
              if (editorMode) onEditorEdgeClick(edge.id);
              else onEdgeClick(edge.id, edge.source, edge.target, edge.capacity_m3s);
            },
          }}
        >
          <Tooltip direction="center" offset={[0, 0]} opacity={0.95}>
            {tooltipContent}
          </Tooltip>
          <Popup>
            <div className="text-xs space-y-1">
              <div className="font-bold text-sm">{edge.id}</div>
              <div className="text-slate-600">
                Aliran: <span className="font-medium">{edge.source} → {edge.target}</span>
              </div>
              <div className="text-slate-600">Kapasitas: {edge.capacity_m3s} m³/s</div>
              <div className="text-slate-600">Panjang: {edge.length_m} m</div>
              {edgeData && (
                <>
                  <div className="border-t border-slate-200 pt-1 mt-1">
                    <div className="text-slate-600">Aliran Simulasi: {edgeData.flow_m3s.toFixed(2)} m³/s</div>
                    <div className="text-slate-600">Utilisasi: {(edgeData.utilization * 100).toFixed(1)}%</div>
                    <div className={edgeData.status === 'overflow' ? 'text-red-600' : edgeData.status === 'warning' ? 'text-yellow-600' : 'text-green-600'}>
                      Status: {edgeData.status === 'overflow' ? 'Meluap' : edgeData.status === 'warning' ? 'Waspada' : 'Aman'}
                    </div>
                  </div>
                </>
              )}
            </div>
          </Popup>
        </Polyline>
      );
    });
  };

  // Find critical edge coordinates for zooming
  const criticalEdgeCoords = criticalEdgeId
    ? network.edges.find(e => e.id === criticalEdgeId)?.coordinates || null
    : null;

  return (
    <div className={`relative h-full w-full${mapTheme === 'dark' ? ' map-theme-dark' : ''}`}>
      <MapContainer
        center={network.center}
        zoom={network.zoom}
        zoomControl={false}
        style={{ height: '100%', width: '100%' }}
        className="z-0"
      >
        <ZoomControl position="bottomleft" />
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        <MapSizeFix />
        <EditorMapClick enabled={editorMode} tool={editorTool} onMapClick={onEditorMapClick} />
        <ResetMapView network={network} resetToken={resetToken} />
        <CriticalEdgeZoom edgeId={criticalEdgeId} edgeCoordinates={criticalEdgeCoords} />
        <ValidationIssueZoom network={network} issue={validationFocus} />
        <LocationMapView location={activeLocation} />
        <MapCenterTracker onChange={onMapCenterChange} />
        {renderEdges()}
        {renderNodes()}
      </MapContainer>
      <div className="absolute bottom-3 left-14 z-[1000] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setResetToken((token) => token + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300/70 bg-white/95 px-2.5 py-2 text-[11px] font-semibold text-slate-700 shadow-lg transition-colors hover:bg-white sm:px-3 sm:text-xs"
          title="Kembalikan peta ke tampilan awal"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          <span>Reset <span className="hidden sm:inline">Zoom Peta</span></span>
        </button>
        <button
          type="button"
          onClick={() => setMapTheme((theme) => theme === 'light' ? 'dark' : 'light')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300/70 bg-white/95 px-2.5 py-2 text-[11px] font-semibold text-slate-700 shadow-lg transition-colors hover:bg-white sm:px-3 sm:text-xs"
          aria-label={`Ganti ke tema peta ${mapTheme === 'light' ? 'gelap' : 'terang'}`}
          title={`Tema ${mapTheme === 'light' ? 'Terang' : 'Gelap'} · klik untuk mengganti`}
        >
          {mapTheme === 'light' ? <Moon className="h-3.5 w-3.5 shrink-0" /> : <Sun className="h-3.5 w-3.5 shrink-0" />}
          Tema: {mapTheme === 'light' ? 'Terang' : 'Gelap'}
        </button>
      </div>
    </div>
  );
}
