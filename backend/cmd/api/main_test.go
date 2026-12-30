package main

import (
	"testing"
	"urban-drainage-flow-graph/backend/internal/engine"
)

func TestLoadAllNetworkDatasets(t *testing.T) {
	networks, err := loadNetworks("../../data")
	if err != nil {
		t.Fatal(err)
	}
	for _, id := range []string{"demo-area-1", "jakarta-selatan", "bandung"} {
		network, ok := networks[id]
		if !ok {
			t.Fatalf("network %q was not loaded", id)
		}
		if id != "demo-area-1" && (len(network.Nodes) < 15 || len(network.Nodes) > 20 || len(network.Edges) < 18 || len(network.Edges) > 24) {
			t.Errorf("%s has %d nodes and %d edges", id, len(network.Nodes), len(network.Edges))
		}
		elevations := make(map[string]float64, len(network.Nodes))
		for _, node := range network.Nodes {
			elevations[node.ID] = node.Elevation
		}
		if id != "demo-area-1" {
			for _, edge := range network.Edges {
				if elevations[edge.Source] <= elevations[edge.Target] {
					t.Errorf("%s edge %s does not descend: %s -> %s", id, edge.ID, edge.Source, edge.Target)
				}
			}
		}
		if _, err := engine.NewSimulator(&network, nil).Run(60, 30, 5); err != nil {
			t.Errorf("%s is not a valid DAG: %v", id, err)
		}
	}
}
