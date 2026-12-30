package engine

import (
	"testing"
	"urban-drainage-flow-graph/backend/internal/model"
)

// TestNormalFlow tests simulation without blockage
func TestNormalFlow(t *testing.T) {
	network := &model.Network{
		ID:     "test-normal",
		Name:   "Normal Flow Test",
		Center: []float64{-7.33, 112.78},
		Zoom:   15,
		Nodes: []model.Node{
			{ID: "N1", Name: "Inlet", Lat: -7.33, Lng: 112.78, Elevation: 10, Type: "inlet", CatchmentAreaHa: 2.0},
			{ID: "N2", Name: "Junction", Lat: -7.331, Lng: 112.781, Elevation: 8, Type: "junction", CatchmentAreaHa: 1.0},
			{ID: "N3", Name: "Outlet", Lat: -7.332, Lng: 112.782, Elevation: 5, Type: "outlet", CatchmentAreaHa: 0.5},
		},
		Edges: []model.Edge{
			{ID: "E1", Source: "N1", Target: "N2", CapacityM3S: 2.0, LengthM: 100, Coordinates: [][]float64{{-7.33, 112.78}, {-7.331, 112.781}}},
			{ID: "E2", Source: "N2", Target: "N3", CapacityM3S: 2.5, LengthM: 120, Coordinates: [][]float64{{-7.331, 112.781}, {-7.332, 112.782}}},
		},
	}

	sim := NewSimulator(network, []model.EdgeOverride{})
	result, err := sim.Run(50.0, 30, 10)

	if err != nil {
		t.Fatalf("Expected no error, got: %v", err)
	}

	if result == nil {
		t.Fatal("Expected result, got nil")
	}

	// With sufficient capacity, should have no overflow
	if result.Summary.TotalOverflowEdges > 0 {
		t.Errorf("Expected no overflow edges in normal flow, got %d", result.Summary.TotalOverflowEdges)
	}

	// Check that timeline was generated
	if len(result.Timeline) == 0 {
		t.Error("Expected timeline steps, got none")
	}

	// Verify all edges are safe or warning
	for _, step := range result.Timeline {
		for edgeID, state := range step.Edges {
			if state.Status == "overflow" {
				t.Errorf("Edge %s should not overflow in normal flow scenario at minute %d", edgeID, step.Minute)
			}
		}
	}
}

// TestBlockedEdgeOverflow tests simulation with blocked edge causing overflow
func TestBlockedEdgeOverflow(t *testing.T) {
	network := &model.Network{
		ID:     "test-blocked",
		Name:   "Blocked Edge Test",
		Center: []float64{-7.33, 112.78},
		Zoom:   15,
		Nodes: []model.Node{
			{ID: "N1", Name: "Inlet", Lat: -7.33, Lng: 112.78, Elevation: 10, Type: "inlet", CatchmentAreaHa: 5.0},
			{ID: "N2", Name: "Junction", Lat: -7.331, Lng: 112.781, Elevation: 8, Type: "junction", CatchmentAreaHa: 3.0},
			{ID: "N3", Name: "Outlet", Lat: -7.332, Lng: 112.782, Elevation: 5, Type: "outlet", CatchmentAreaHa: 1.0},
		},
		Edges: []model.Edge{
			{ID: "E1", Source: "N1", Target: "N2", CapacityM3S: 1.0, LengthM: 100, Coordinates: [][]float64{{-7.33, 112.78}, {-7.331, 112.781}}},
			{ID: "E2", Source: "N2", Target: "N3", CapacityM3S: 1.2, LengthM: 120, Coordinates: [][]float64{{-7.331, 112.781}, {-7.332, 112.782}}},
		},
	}

	// Block E1 with 20% capacity
	overrides := []model.EdgeOverride{
		{EdgeID: "E1", CapacityMultiplier: 0.2},
	}

	sim := NewSimulator(network, overrides)
	result, err := sim.Run(80.0, 60, 10)

	if err != nil {
		t.Fatalf("Expected no error, got: %v", err)
	}

	// Should have overflow due to blockage
	if result.Summary.TotalOverflowEdges == 0 {
		t.Error("Expected overflow edges due to blockage, got none")
	}

	// Check that E1 has overflow at some point
	hasE1Overflow := false
	for _, step := range result.Timeline {
		if state, exists := step.Edges["E1"]; exists {
			if state.Status == "overflow" {
				hasE1Overflow = true
				// Verify overflow calculation
				if state.OverflowM3S <= 0 {
					t.Errorf("Expected positive overflow for E1 at minute %d, got %f", step.Minute, state.OverflowM3S)
				}
				// Verify effective capacity is reduced
				expectedCapacity := 1.0 * 0.2 // 1.0 * 0.2 = 0.2
				if state.EffectiveCapacityM3S != expectedCapacity {
					t.Errorf("Expected effective capacity %f for E1, got %f", expectedCapacity, state.EffectiveCapacityM3S)
				}
			}
		}
	}

	if !hasE1Overflow {
		t.Error("Expected E1 to overflow at some point, but it didn't")
	}

	// Verify summary metrics
	if result.Summary.FirstOverflowMinute < 0 {
		t.Error("Expected first overflow minute to be set")
	}

	if result.Summary.MostCriticalEdgeID == "" {
		t.Error("Expected most critical edge to be identified")
	}

	if result.Summary.PeakOverflowM3S <= 0 {
		t.Error("Expected positive peak overflow")
	}
}

// TestCycleDetection tests that cycles in the graph are properly detected
func TestCycleDetection(t *testing.T) {
	network := &model.Network{
		ID:     "test-cycle",
		Name:   "Cycle Detection Test",
		Center: []float64{-7.33, 112.78},
		Zoom:   15,
		Nodes: []model.Node{
			{ID: "N1", Name: "Node 1", Lat: -7.33, Lng: 112.78, Elevation: 10, Type: "inlet", CatchmentAreaHa: 2.0},
			{ID: "N2", Name: "Node 2", Lat: -7.331, Lng: 112.781, Elevation: 8, Type: "junction", CatchmentAreaHa: 1.0},
			{ID: "N3", Name: "Node 3", Lat: -7.332, Lng: 112.782, Elevation: 9, Type: "junction", CatchmentAreaHa: 1.0},
		},
		Edges: []model.Edge{
			{ID: "E1", Source: "N1", Target: "N2", CapacityM3S: 1.0, LengthM: 100, Coordinates: [][]float64{{-7.33, 112.78}, {-7.331, 112.781}}},
			{ID: "E2", Source: "N2", Target: "N3", CapacityM3S: 1.0, LengthM: 100, Coordinates: [][]float64{{-7.331, 112.781}, {-7.332, 112.782}}},
			{ID: "E3", Source: "N3", Target: "N1", CapacityM3S: 1.0, LengthM: 100, Coordinates: [][]float64{{-7.332, 112.782}, {-7.33, 112.78}}}, // Creates cycle
		},
	}

	sim := NewSimulator(network, []model.EdgeOverride{})
	result, err := sim.Run(50.0, 30, 10)

	if err == nil {
		t.Fatal("Expected cycle detection error, got none")
	}

	if err.Error() != "graph contains a cycle" {
		t.Errorf("Expected 'graph contains a cycle' error, got: %v", err)
	}

	if result != nil {
		t.Error("Expected nil result when cycle is detected")
	}
}

// TestFlowDistribution tests proper flow distribution at nodes with multiple outgoing edges
func TestFlowDistribution(t *testing.T) {
	network := &model.Network{
		ID:     "test-distribution",
		Name:   "Flow Distribution Test",
		Center: []float64{-7.33, 112.78},
		Zoom:   15,
		Nodes: []model.Node{
			{ID: "N1", Name: "Inlet", Lat: -7.33, Lng: 112.78, Elevation: 10, Type: "inlet", CatchmentAreaHa: 10.0},
			{ID: "N2", Name: "Junction A", Lat: -7.331, Lng: 112.781, Elevation: 7, Type: "junction", CatchmentAreaHa: 0.0},
			{ID: "N3", Name: "Junction B", Lat: -7.331, Lng: 112.783, Elevation: 7, Type: "junction", CatchmentAreaHa: 0.0},
			{ID: "N4", Name: "Outlet", Lat: -7.332, Lng: 112.782, Elevation: 5, Type: "outlet", CatchmentAreaHa: 0.0},
		},
		Edges: []model.Edge{
			{ID: "E1", Source: "N1", Target: "N2", CapacityM3S: 2.0, LengthM: 100, Coordinates: [][]float64{{-7.33, 112.78}, {-7.331, 112.781}}},
			{ID: "E2", Source: "N1", Target: "N3", CapacityM3S: 1.0, LengthM: 100, Coordinates: [][]float64{{-7.33, 112.78}, {-7.331, 112.783}}},
			{ID: "E3", Source: "N2", Target: "N4", CapacityM3S: 2.0, LengthM: 100, Coordinates: [][]float64{{-7.331, 112.781}, {-7.332, 112.782}}},
			{ID: "E4", Source: "N3", Target: "N4", CapacityM3S: 1.0, LengthM: 100, Coordinates: [][]float64{{-7.331, 112.783}, {-7.332, 112.782}}},
		},
	}

	sim := NewSimulator(network, []model.EdgeOverride{})
	result, err := sim.Run(60.0, 20, 10)

	if err != nil {
		t.Fatalf("Expected no error, got: %v", err)
	}

	// Check flow distribution at first time step (after ramp-up)
	if len(result.Timeline) < 2 {
		t.Fatal("Expected at least 2 timeline steps")
	}

	// Get a step after ramp-up (e.g., step at minute 20)
	var testStep *model.TimelineStep
	for _, step := range result.Timeline {
		if step.Minute == 20 {
			testStep = &step
			break
		}
	}

	if testStep == nil {
		t.Fatal("Could not find test step at minute 20")
	}

	// E1 has capacity 2.0, E2 has capacity 1.0
	// Flow should be distributed 2:1 (proportional to capacity)
	e1State := testStep.Edges["E1"]
	e2State := testStep.Edges["E2"]

	// E1 should carry approximately twice the flow of E2
	ratio := e1State.FlowM3S / e2State.FlowM3S
	expectedRatio := 2.0

	// Allow some tolerance due to rounding
	if ratio < expectedRatio*0.95 || ratio > expectedRatio*1.05 {
		t.Errorf("Expected flow ratio ~%f between E1 and E2, got %f (E1: %f, E2: %f)",
			expectedRatio, ratio, e1State.FlowM3S, e2State.FlowM3S)
	}

	// Verify that total flow is conserved (E1 + E2 should equal E3 + E4)
	totalOutFromN1 := e1State.FlowM3S + e2State.FlowM3S
	e3State := testStep.Edges["E3"]
	e4State := testStep.Edges["E4"]
	totalIntoN4 := e3State.FlowM3S + e4State.FlowM3S

	// Allow small tolerance for rounding errors
	if totalOutFromN1 > 0 && totalIntoN4 > 0 {
		diff := totalOutFromN1 - totalIntoN4
		if diff < -0.01 || diff > 0.01 {
			t.Errorf("Flow conservation violated: out from N1 = %f, into N4 = %f, diff = %f",
				totalOutFromN1, totalIntoN4, diff)
		}
	}
}
