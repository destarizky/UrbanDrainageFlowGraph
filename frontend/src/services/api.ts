import { ErrorResponse, Network, NetworkSummary, SimulationResponse, SimulationRequest, WeatherCurrentResponse } from '../types/drainage';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8080/api/v1';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  isLoading: boolean;
}

/**
 * Check if the backend API is healthy
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Fetch network data by ID
 */
export async function getNetwork(networkId: string): Promise<Network | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/networks/${networkId}`);
    if (!response.ok) {
      const error = (await response.json()) as ErrorResponse;
      throw new Error(error.error || 'Failed to fetch network');
    }
    return await response.json();
  } catch (err) {
    console.error('Error fetching network:', err);
    return null;
  }
}

export async function getNetworks(): Promise<NetworkSummary[]> {
  const response = await fetch(`${API_BASE_URL}/networks`);
  if (response.status === 404) {
    throw new Error('Backend yang berjalan belum memuat daftar wilayah. Hentikan lalu jalankan ulang backend dari folder backend.');
  }
  if (!response.ok) throw new Error('Daftar wilayah gagal dimuat');
  return (await response.json()) as NetworkSummary[];
}

export async function getCurrentWeather(networkId: string): Promise<WeatherCurrentResponse> {
  const response = await fetch(`${API_BASE_URL}/weather/current?network_id=${encodeURIComponent(networkId)}`);
  if (!response.ok) {
    let message = response.status === 404
      ? 'Route cuaca belum aktif. Hentikan lalu jalankan ulang backend dari folder backend.'
      : 'Data cuaca gagal dimuat';
    try {
      const error = (await response.json()) as ErrorResponse;
      message = error.error || message;
    } catch {
      // Some old backend routes return plain-text 404 responses.
    }
    throw new Error(message);
  }
  return (await response.json()) as WeatherCurrentResponse;
}

export async function getCurrentWeatherByCoords(lat: number, lng: number): Promise<WeatherCurrentResponse> {
  const query = new URLSearchParams({ lat: String(lat), lng: String(lng) });
  const response = await fetch(`${API_BASE_URL}/weather/current?${query}`);
  if (!response.ok) {
    const error = (await response.json()) as ErrorResponse;
    throw new Error(error.error || 'Data cuaca gagal dimuat');
  }
  return (await response.json()) as WeatherCurrentResponse;
}

export interface LocationSearchResult {
  name: string;
  display_name: string;
  lat: string;
  lon: string;
  address?: { city?: string; town?: string; village?: string; state?: string; county?: string };
}

export async function searchLocations(query: string, signal?: AbortSignal): Promise<LocationSearchResult[]> {
  const params = new URLSearchParams({ format: 'json', limit: '5', countrycodes: 'id', q: query });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('Pencarian lokasi gagal. Periksa koneksi internet lalu coba lagi.');
  return (await response.json()) as LocationSearchResult[];
}

/**
 * Run simulation on the backend
 */
export async function runSimulation(request: SimulationRequest): Promise<SimulationResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/simulations/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = (await response.json()) as ErrorResponse;
      throw new Error(error.error || 'Simulation failed');
    }

    return (await response.json()) as SimulationResponse;
  } catch (err) {
    console.error('Error running simulation:', err);
    throw err;
  }
}
