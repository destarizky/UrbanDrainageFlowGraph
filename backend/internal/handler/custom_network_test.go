package handler

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"urban-drainage-flow-graph/backend/internal/model"

	"github.com/go-chi/chi/v5"
)

func TestRunSimulationWithCustomNetwork(t *testing.T) {
	cases := []struct {
		name       string
		network    model.Network
		wantStatus int
		wantError  string
	}{
		{
			name: "valid DAG",
			network: model.Network{
				ID: "custom", Nodes: []model.Node{{ID: "A", Type: "inlet", CatchmentAreaHa: 1}, {ID: "B", Type: "outlet"}},
				Edges: []model.Edge{{ID: "E1", Source: "A", Target: "B", CapacityM3S: 2}},
			},
			wantStatus: http.StatusOK,
		},
		{
			name: "cycle",
			network: model.Network{
				ID: "custom", Nodes: []model.Node{{ID: "A"}, {ID: "B"}},
				Edges: []model.Edge{{ID: "E1", Source: "A", Target: "B", CapacityM3S: 2}, {ID: "E2", Source: "B", Target: "A", CapacityM3S: 2}},
			},
			wantStatus: http.StatusBadRequest,
			wantError:  "graph contains a cycle",
		},
		{
			name: "unknown edge node",
			network: model.Network{
				ID: "custom", Nodes: []model.Node{{ID: "A"}},
				Edges: []model.Edge{{ID: "E1", Source: "A", Target: "missing"}},
			},
			wantStatus: http.StatusBadRequest,
			wantError:  "custom_network edge references an unknown node",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			body, err := json.Marshal(model.SimulationRequest{
				NetworkID: "network-not-loaded", CustomNetwork: &tc.network,
				RainIntensityMmh: 80, DurationMin: 30, StepMin: 5,
			})
			if err != nil {
				t.Fatal(err)
			}
			h := NewHandler(map[string]model.Network{})
			router := chi.NewRouter()
			router.Post("/simulations/run", h.RunSimulation)
			recorder := httptest.NewRecorder()
			router.ServeHTTP(recorder, httptest.NewRequest(http.MethodPost, "/simulations/run", bytes.NewReader(body)))
			if recorder.Code != tc.wantStatus {
				t.Fatalf("status = %d, want %d; body: %s", recorder.Code, tc.wantStatus, recorder.Body.String())
			}
			if tc.wantError != "" && !strings.Contains(recorder.Body.String(), tc.wantError) {
				t.Fatalf("body %q does not contain %q", recorder.Body.String(), tc.wantError)
			}
		})
	}
}

func TestGetNetworksReturnsSummaryList(t *testing.T) {
	h := NewHandler(map[string]model.Network{
		"bandung":         {ID: "bandung", Name: "Bandung", Center: []float64{-6.9, 107.6}, Zoom: 14, Nodes: []model.Node{{ID: "N1"}}, Edges: []model.Edge{{ID: "E1"}, {ID: "E2"}}},
		"jakarta-selatan": {ID: "jakarta-selatan", Name: "Jakarta Selatan", Center: []float64{-6.2, 106.8}, Zoom: 14},
	})
	router := chi.NewRouter()
	router.Get("/networks", h.GetNetworks)
	recorder := httptest.NewRecorder()
	router.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/networks", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusOK)
	}
	var summaries []model.NetworkSummary
	if err := json.Unmarshal(recorder.Body.Bytes(), &summaries); err != nil {
		t.Fatal(err)
	}
	if len(summaries) != 2 || summaries[0].ID != "bandung" || summaries[0].NodeCount != 1 || summaries[0].EdgeCount != 2 {
		t.Fatalf("unexpected summary list: %+v", summaries)
	}
}
