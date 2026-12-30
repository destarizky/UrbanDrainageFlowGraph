package handler

import (
	"context"
	"encoding/json"
	"math"
	"net/http"
	"sort"
	"strconv"
	"urban-drainage-flow-graph/backend/internal/engine"
	"urban-drainage-flow-graph/backend/internal/model"
	"urban-drainage-flow-graph/backend/internal/weather"

	"github.com/go-chi/chi/v5"
)

// Handler holds the network data and handles HTTP requests
type Handler struct {
	networks map[string]model.Network
	weather  weatherFetcher
}

type weatherFetcher interface {
	Current(context.Context, string, float64, float64) (model.WeatherCurrentResponse, error)
}

// NewHandler creates a new handler with the given networks
func NewHandler(networks map[string]model.Network) *Handler {
	return &Handler{
		networks: networks,
		weather:  weather.NewService(),
	}
}

// GetCurrentWeather handles GET /api/v1/weather/current.
func (h *Handler) GetCurrentWeather(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	networkID := query.Get("network_id")
	lat, lng := 0.0, 0.0
	_, hasLat := query["lat"]
	_, hasLng := query["lng"]
	if hasLat != hasLng {
		h.respondError(w, http.StatusBadRequest, "lat and lng must be provided together")
		return
	}
	if hasLat {
		var err error
		lat, err = strconv.ParseFloat(query.Get("lat"), 64)
		if err == nil {
			lng, err = strconv.ParseFloat(query.Get("lng"), 64)
		}
		if err != nil || !validCoordinates(lat, lng) {
			h.respondError(w, http.StatusBadRequest, "invalid coordinates")
			return
		}
	} else {
		if networkID == "" {
			h.respondError(w, http.StatusBadRequest, "network_id is required when coordinates are omitted")
			return
		}
		network, exists := h.networks[networkID]
		if !exists {
			h.respondError(w, http.StatusNotFound, "network not found")
			return
		}
		if len(network.Center) != 2 {
			h.respondError(w, http.StatusBadRequest, "network has invalid center coordinates")
			return
		}
		lat, lng = network.Center[0], network.Center[1]
	}
	if !validCoordinates(lat, lng) {
		h.respondError(w, http.StatusBadRequest, "network has invalid center coordinates")
		return
	}

	result, err := h.weather.Current(r.Context(), networkID, lat, lng)
	if err != nil {
		h.respondError(w, http.StatusBadGateway, "gagal mengambil data cuaca real-time")
		return
	}
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(result)
}

func validCoordinates(lat, lng float64) bool {
	return !math.IsNaN(lat) && !math.IsInf(lat, 0) && !math.IsNaN(lng) && !math.IsInf(lng, 0) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
}

// Health handles GET /api/v1/health
func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
}

// GetNetwork handles GET /api/v1/networks/{network_id}
func (h *Handler) GetNetwork(w http.ResponseWriter, r *http.Request) {
	networkID := chi.URLParam(r, "network_id")

	network, exists := h.networks[networkID]
	if !exists {
		h.respondError(w, http.StatusNotFound, "network not found")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(network)
}

// GetNetworks handles GET /api/v1/networks.
func (h *Handler) GetNetworks(w http.ResponseWriter, _ *http.Request) {
	ids := make([]string, 0, len(h.networks))
	for id := range h.networks {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	result := make([]model.NetworkSummary, 0, len(ids))
	for _, id := range ids {
		network := h.networks[id]
		result = append(result, model.NetworkSummary{
			ID: id, Name: network.Name, Center: network.Center, Zoom: network.Zoom,
			NodeCount: len(network.Nodes), EdgeCount: len(network.Edges),
		})
	}
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(result)
}

// RunSimulation handles POST /api/v1/simulations/run
func (h *Handler) RunSimulation(w http.ResponseWriter, r *http.Request) {
	var req model.SimulationRequest

	// Parse request body
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		h.respondError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	// Validate request
	if req.RainIntensityMmh < 0 {
		h.respondError(w, http.StatusBadRequest, "rain_intensity_mmh must be non-negative")
		return
	}

	if req.DurationMin <= 0 || req.StepMin <= 0 {
		h.respondError(w, http.StatusBadRequest, "duration_min and step_min must be positive")
		return
	}

	var network model.Network
	if req.CustomNetwork != nil {
		network = *req.CustomNetwork
		if len(network.Nodes) < 1 || len(network.Edges) < 1 {
			h.respondError(w, http.StatusBadRequest, "custom_network must contain at least one node and one edge")
			return
		}
		nodeIDs := make(map[string]bool, len(network.Nodes))
		for _, node := range network.Nodes {
			if node.ID == "" || nodeIDs[node.ID] {
				h.respondError(w, http.StatusBadRequest, "custom_network has missing or duplicate node ids")
				return
			}
			nodeIDs[node.ID] = true
		}
		for _, edge := range network.Edges {
			if edge.ID == "" || !nodeIDs[edge.Source] || !nodeIDs[edge.Target] {
				h.respondError(w, http.StatusBadRequest, "custom_network edge references an unknown node")
				return
			}
		}
	} else {
		var exists bool
		network, exists = h.networks[req.NetworkID]
		if !exists {
			h.respondError(w, http.StatusNotFound, "network not found")
			return
		}
	}

	// Run simulation
	sim := engine.NewSimulator(&network, req.EdgeOverrides)
	result, err := sim.Run(req.RainIntensityMmh, req.DurationMin, req.StepMin)
	if err != nil {
		if err.Error() == "graph contains a cycle" {
			h.respondError(w, http.StatusBadRequest, err.Error())
		} else {
			h.respondError(w, http.StatusBadRequest, err.Error())
		}
		return
	}

	// Return result
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

// respondError sends an error response
func (h *Handler) respondError(w http.ResponseWriter, statusCode int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	json.NewEncoder(w).Encode(model.ErrorResponse{Error: message})
}
