export interface Node {
  id: string;
  name: string;
  lat: number;
  lng: number;
  elevation: number;
  type: 'inlet' | 'junction' | 'outlet';
  catchment_area_ha: number;
}

export interface Edge {
  id: string;
  source: string;
  target: string;
  capacity_m3s: number;
  length_m: number;
  coordinates: Array<[number, number]>;
}

export interface Network {
  id: string;
  name: string;
  center: [number, number];
  zoom: number;
  nodes: Node[];
  edges: Edge[];
}

export interface NetworkSummary {
  id: string;
  name: string;
  center: [number, number];
  zoom: number;
  node_count: number;
  edge_count: number;
}

export interface EdgeOverride {
  edge_id: string;
  capacity_multiplier: number;
}

export interface SimulationRequest {
  network_id: string;
  rain_intensity_mmh: number;
  duration_min: number;
  step_min: number;
  edge_overrides: EdgeOverride[];
  custom_network?: Network;
}

export interface EdgeState {
  flow_m3s: number;
  effective_capacity_m3s: number;
  utilization: number;
  overflow_m3s: number;
  status: 'safe' | 'warning' | 'overflow';
}

export interface TimelineStep {
  minute: number;
  edges: Record<string, EdgeState>;
}

export interface SimulationSummary {
  total_overflow_edges: number;
  first_overflow_minute: number | null;
  most_critical_edge_id: string;
  peak_overflow_m3s: number;
}

export interface SimulationResponse {
  summary: SimulationSummary;
  timeline: TimelineStep[];
}

export interface WeatherCurrentResponse {
  network_id: string;
  lat: number;
  lng: number;
  precipitation_mmh: number;
  rain_mmh: number;
  temperature_c: number;
  weather_code: number;
  condition_label: string;
  fetched_at: string;
  source: 'Open-Meteo';
  is_cached: boolean;
}

export interface ErrorResponse {
  error: string;
}
