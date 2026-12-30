package engine

import (
	"errors"
	"math"
	"urban-drainage-flow-graph/backend/internal/model"
)

const (
	RunoffCoeff = 0.7    // Urban area runoff coefficient
	RampUpRatio = 0.2    // 20% of duration for rain ramp-up
	SafeThreshold = 0.75 // Utilization threshold for "safe" status
)

// Simulator handles the hydrological simulation
type Simulator struct {
	network       *model.Network
	edgeMap       map[string]*model.Edge
	nodeMap       map[string]*model.Node
	overrideMap   map[string]float64 // edge_id -> capacity_multiplier
}

// NewSimulator creates a new simulator instance
func NewSimulator(network *model.Network, overrides []model.EdgeOverride) *Simulator {
	sim := &Simulator{
		network:     network,
		edgeMap:     make(map[string]*model.Edge),
		nodeMap:     make(map[string]*model.Node),
		overrideMap: make(map[string]float64),
	}

	// Build edge and node maps
	for i := range network.Edges {
		sim.edgeMap[network.Edges[i].ID] = &network.Edges[i]
	}
	for i := range network.Nodes {
		sim.nodeMap[network.Nodes[i].ID] = &network.Nodes[i]
	}

	// Build override map
	for _, override := range overrides {
		sim.overrideMap[override.EdgeID] = override.CapacityMultiplier
	}

	return sim
}

// Run executes the simulation and returns the result
func (s *Simulator) Run(rainIntensity float64, durationMin int, stepMin int) (*model.SimulationResponse, error) {
	// Validate input
	if rainIntensity < 0 {
		return nil, errors.New("rain_intensity_mmh must be non-negative")
	}
	if durationMin <= 0 || stepMin <= 0 {
		return nil, errors.New("duration_min and step_min must be positive")
	}

	// Perform topological sort and detect cycles
	topoOrder, err := s.topologicalSort()
	if err != nil {
		return nil, err
	}

	// Initialize response
	response := &model.SimulationResponse{
		Summary: model.SimulationSummary{
			FirstOverflowMinute: -1,
		},
		Timeline: []model.TimelineStep{},
	}

	overflowEdges := make(map[string]bool)
	maxOverflow := 0.0
	var criticalEdgeID string

	// Simulate each time step
	for t := 0; t <= durationMin; t += stepMin {
		currentRain := s.calculateCurrentRain(rainIntensity, t, durationMin)
		edgeStates := s.simulateTimeStep(topoOrder, currentRain)

		// Update summary metrics
		for edgeID, state := range edgeStates {
			if state.Status == "overflow" {
				overflowEdges[edgeID] = true
				if response.Summary.FirstOverflowMinute == -1 {
					response.Summary.FirstOverflowMinute = t
				}
				if state.OverflowM3S > maxOverflow {
					maxOverflow = state.OverflowM3S
					criticalEdgeID = edgeID
				}
			}
		}

		response.Timeline = append(response.Timeline, model.TimelineStep{
			Minute: t,
			Edges:  edgeStates,
		})
	}

	// Finalize summary
	response.Summary.TotalOverflowEdges = len(overflowEdges)
	response.Summary.MostCriticalEdgeID = criticalEdgeID
	response.Summary.PeakOverflowM3S = maxOverflow

	return response, nil
}

// topologicalSort performs Kahn's Algorithm for topological sorting and cycle detection
func (s *Simulator) topologicalSort() ([]string, error) {
	// Build adjacency list and in-degree map
	adjList := make(map[string][]string)
	inDegree := make(map[string]int)

	// Initialize all nodes with in-degree 0
	for nodeID := range s.nodeMap {
		inDegree[nodeID] = 0
		adjList[nodeID] = []string{}
	}

	// Build the graph
	for _, edge := range s.network.Edges {
		adjList[edge.Source] = append(adjList[edge.Source], edge.Target)
		inDegree[edge.Target]++
	}

	// Initialize queue with nodes having in-degree 0
	queue := []string{}
	for nodeID, degree := range inDegree {
		if degree == 0 {
			queue = append(queue, nodeID)
		}
	}

	// Process queue
	topoOrder := []string{}
	for len(queue) > 0 {
		current := queue[0]
		queue = queue[1:]
		topoOrder = append(topoOrder, current)

		for _, neighbor := range adjList[current] {
			inDegree[neighbor]--
			if inDegree[neighbor] == 0 {
				queue = append(queue, neighbor)
			}
		}
	}

	// Check for cycles
	if len(topoOrder) != len(s.nodeMap) {
		return nil, errors.New("graph contains a cycle")
	}

	return topoOrder, nil
}

// calculateCurrentRain computes the rain intensity with ramp-up effect
func (s *Simulator) calculateCurrentRain(maxRain float64, currentMin int, totalMin int) float64 {
	rampUpDuration := int(float64(totalMin) * RampUpRatio)
	if currentMin <= rampUpDuration && rampUpDuration > 0 {
		return maxRain * float64(currentMin) / float64(rampUpDuration)
	}
	return maxRain
}

// simulateTimeStep simulates one time step and returns edge states
func (s *Simulator) simulateTimeStep(topoOrder []string, currentRain float64) map[string]model.EdgeState {
	// Calculate local runoff for each node
	localRunoff := make(map[string]float64)
	for nodeID, node := range s.nodeMap {
		// runoff_m3s = 0.00278 * runoff_coeff * rain_mmh * catchment_area_ha
		localRunoff[nodeID] = 0.00278 * RunoffCoeff * currentRain * node.CatchmentAreaHa
	}

	// Track accumulated inflow at each node
	accumulatedInflow := make(map[string]float64)
	for nodeID := range s.nodeMap {
		accumulatedInflow[nodeID] = 0
	}

	// Track edge states
	edgeStates := make(map[string]model.EdgeState)

	// Process nodes in topological order
	for _, nodeID := range topoOrder {
		totalInflow := localRunoff[nodeID] + accumulatedInflow[nodeID]

		// Get outgoing edges from this node
		outEdges := s.getOutgoingEdges(nodeID)
		if len(outEdges) == 0 {
			// This is an outlet node
			continue
		}

		// Calculate total effective capacity
		totalEffectiveCapacity := 0.0
		for _, edge := range outEdges {
			multiplier := s.getCapacityMultiplier(edge.ID)
			effectiveCapacity := edge.CapacityM3S * multiplier
			totalEffectiveCapacity += effectiveCapacity
		}

		// Distribute flow to outgoing edges
		for _, edge := range outEdges {
			multiplier := s.getCapacityMultiplier(edge.ID)
			effectiveCapacity := edge.CapacityM3S * multiplier

			// Calculate flow allocation
			var flow float64
			if totalEffectiveCapacity > 0 {
				// Proportional distribution based on effective capacity
				flow = totalInflow * (effectiveCapacity / totalEffectiveCapacity)
			} else {
				// Equal distribution if all capacities are zero
				flow = totalInflow / float64(len(outEdges))
			}

			// Calculate edge state
			state := s.calculateEdgeState(flow, effectiveCapacity)
			edgeStates[edge.ID] = state

			// Route flow to target node
			accumulatedInflow[edge.Target] += state.FlowM3S
			if state.Status == "overflow" {
				// Only routed flow reaches the target; overflow is "lost"
				// (already handled in calculateEdgeState)
			}
		}
	}

	return edgeStates
}

// getOutgoingEdges returns all edges originating from a given node
func (s *Simulator) getOutgoingEdges(nodeID string) []*model.Edge {
	var outEdges []*model.Edge
	for i := range s.network.Edges {
		if s.network.Edges[i].Source == nodeID {
			outEdges = append(outEdges, &s.network.Edges[i])
		}
	}
	return outEdges
}

// getCapacityMultiplier returns the capacity multiplier for an edge (default 1.0)
func (s *Simulator) getCapacityMultiplier(edgeID string) float64 {
	if multiplier, exists := s.overrideMap[edgeID]; exists {
		return multiplier
	}
	return 1.0
}

// calculateEdgeState computes the state of an edge given flow and capacity
func (s *Simulator) calculateEdgeState(flow float64, effectiveCapacity float64) model.EdgeState {
	state := model.EdgeState{
		EffectiveCapacityM3S: effectiveCapacity,
	}

	// Prevent division by zero
	if effectiveCapacity < 0.0001 {
		effectiveCapacity = 0.0001
	}

	utilization := flow / effectiveCapacity

	if flow > state.EffectiveCapacityM3S {
		// Overflow condition
		state.OverflowM3S = flow - state.EffectiveCapacityM3S
		state.FlowM3S = state.EffectiveCapacityM3S // Only capacity amount is routed
		state.Utilization = utilization
		state.Status = "overflow"
	} else if utilization >= SafeThreshold {
		// Warning condition
		state.OverflowM3S = 0
		state.FlowM3S = flow
		state.Utilization = utilization
		state.Status = "warning"
	} else {
		// Safe condition
		state.OverflowM3S = 0
		state.FlowM3S = flow
		state.Utilization = utilization
		state.Status = "safe"
	}

	// Round to avoid floating point precision issues
	state.FlowM3S = math.Round(state.FlowM3S*10000) / 10000
	state.OverflowM3S = math.Round(state.OverflowM3S*10000) / 10000
	state.Utilization = math.Round(state.Utilization*10000) / 10000

	return state
}
