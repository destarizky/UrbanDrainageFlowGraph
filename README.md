# Urban Drainage Flow Graph

Visualisasi dan simulasi aliran drainase perkotaan berbasis graph dengan integrasi data cuaca real-time.

## Fitur

- **Visualisasi Map Interaktif** - Peta drainase dengan Leaflet dan OpenStreetMap
- **Simulasi Flow** - Engine simulasi aliran air berbasis graph algorithm
- **Integrasi Cuaca** - Data curah hujan real-time untuk prediksi banjir
- **Custom Network Editor** - Buat dan edit jaringan drainase custom
- **Video Presentation** - Automated video generation dengan Remotion

## Tech Stack

- **Frontend**: React 19, TypeScript, Leaflet, TailwindCSS, Vite
- **Backend**: Go 1.23+, Gin framework
- **Video**: Remotion, React

## Setup

### Frontend
```bash
cd frontend
pnpm install
cp .env.example .env
pnpm dev
```

### Backend
```bash
cd backend
go mod download
go run cmd/api/main.go
```

### Video Generation
```bash
cd video
pnpm install
pnpm dev
```

## Environment Variables

Frontend `.env`:
```
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

## License

MIT
