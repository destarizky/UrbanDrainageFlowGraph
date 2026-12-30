package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"urban-drainage-flow-graph/backend/internal/handler"
	"urban-drainage-flow-graph/backend/internal/model"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
)

func main() {
	// Load network data from JSON file
	networks, err := loadNetworks("data")
	if err != nil {
		log.Fatalf("Failed to load network data: %v", err)
	}

	log.Printf("Loaded %d network(s)", len(networks))

	// Create handler
	h := handler.NewHandler(networks)

	// Setup router
	r := chi.NewRouter()

	// Middleware
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(corsMiddleware)

	// Routes
	r.Route("/api/v1", func(r chi.Router) {
		r.Get("/health", h.Health)
		r.Get("/networks", h.GetNetworks)
		r.Get("/networks/{network_id}", h.GetNetwork)
		r.Get("/weather/current", h.GetCurrentWeather)
		r.Post("/simulations/run", h.RunSimulation)
	})

	// Start server
	port := "8080"
	log.Printf("Server starting on port %s...", port)
	log.Printf("CORS enabled for http://localhost:5173")
	if err := http.ListenAndServe(":"+port, r); err != nil {
		log.Fatalf("Server failed to start: %v", err)
	}
}

// loadNetworks loads network data from a JSON file
func loadNetworks(dataDir string) (map[string]model.Network, error) {
	entries, err := os.ReadDir(dataDir)
	if err != nil {
		return nil, fmt.Errorf("failed to read data directory: %w", err)
	}
	networks := make(map[string]model.Network)
	for _, entry := range entries {
		if entry.IsDir() || filepath.Ext(entry.Name()) != ".json" {
			continue
		}
		file, err := os.Open(filepath.Join(dataDir, entry.Name()))
		if err != nil {
			return nil, fmt.Errorf("failed to open %s: %w", entry.Name(), err)
		}
		var network model.Network
		decodeErr := json.NewDecoder(file).Decode(&network)
		closeErr := file.Close()
		if decodeErr != nil {
			return nil, fmt.Errorf("failed to decode %s: %w", entry.Name(), decodeErr)
		}
		if closeErr != nil {
			return nil, fmt.Errorf("failed to close %s: %w", entry.Name(), closeErr)
		}
		if network.ID == "" || len(network.Nodes) == 0 || len(network.Edges) == 0 {
			return nil, fmt.Errorf("%s is not a valid network dataset", entry.Name())
		}
		if _, duplicate := networks[network.ID]; duplicate {
			return nil, fmt.Errorf("duplicate network id %q", network.ID)
		}
		networks[network.ID] = network
	}
	if len(networks) == 0 {
		return nil, fmt.Errorf("no network datasets found in %s", dataDir)
	}

	return networks, nil
}

// corsMiddleware enables CORS for local development
func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "http://localhost:5173")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		w.Header().Set("Access-Control-Allow-Credentials", "true")

		// Handle preflight requests
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}
