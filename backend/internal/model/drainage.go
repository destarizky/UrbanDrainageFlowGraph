package model

// Node represents a junction, inlet, or outlet in the drainage network
type Node struct {
	ID              string  `json:"id"`
	Name            string  `json:"name"`
	Lat             float64 `json:"lat"`
	Lng             float64 `json:"lng"`
	Elevation       float64 `json:"elevation"`
	Type            string  `json:"type"` // "inlet", "junction", or "outlet"
	CatchmentAreaHa float64 `json:"catchment_area_ha"`
}

// Edge represents a drainage channel between two nodes
type Edge struct {
	ID          string      `json:"id"`
	Source      string      `json:"source"`
	Target      string      `json:"target"`
	CapacityM3S float64     `json:"capacity_m3s"`
	LengthM     float64     `json:"length_m"`
	Coordinates [][]float64 `json:"coordinates"` // array of [lat, lng]
}

// Network represents the complete drainage network
type Network struct {
	ID     string    `json:"id"`
	Name   string    `json:"name"`
	Center []float64 `json:"center"` // [lat, lng]
	Zoom   int       `json:"zoom"`
	Nodes  []Node    `json:"nodes"`
	Edges  []Edge    `json:"edges"`
}

type NetworkSummary struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Center    []float64 `json:"center"`
	Zoom      int       `json:"zoom"`
	NodeCount int       `json:"node_count"`
	EdgeCount int       `json:"edge_count"`
}

// EdgeOverride represents user-defined capacity reduction for a specific edge
type EdgeOverride struct {
	EdgeID             string  `json:"edge_id"`
	CapacityMultiplier float64 `json:"capacity_multiplier"`
}

// SimulationRequest represents the input payload for running a simulation
type SimulationRequest struct {
	NetworkID        string         `json:"network_id"`
	CustomNetwork    *Network       `json:"custom_network,omitempty"`
	RainIntensityMmh float64        `json:"rain_intensity_mmh"`
	DurationMin      int            `json:"duration_min"`
	StepMin          int            `json:"step_min"`
	EdgeOverrides    []EdgeOverride `json:"edge_overrides"`
}

// EdgeState represents the state of an edge at a specific time step
type EdgeState struct {
	FlowM3S              float64 `json:"flow_m3s"`
	EffectiveCapacityM3S float64 `json:"effective_capacity_m3s"`
	Utilization          float64 `json:"utilization"`
	OverflowM3S          float64 `json:"overflow_m3s"`
	Status               string  `json:"status"` // "safe", "warning", or "overflow"
}

// TimelineStep represents the state of all edges at a specific minute
type TimelineStep struct {
	Minute int                  `json:"minute"`
	Edges  map[string]EdgeState `json:"edges"`
}

// SimulationSummary provides high-level metrics about the simulation
type SimulationSummary struct {
	TotalOverflowEdges  int     `json:"total_overflow_edges"`
	FirstOverflowMinute int     `json:"first_overflow_minute"`
	MostCriticalEdgeID  string  `json:"most_critical_edge_id"`
	PeakOverflowM3S     float64 `json:"peak_overflow_m3s"`
}

// SimulationResponse represents the complete simulation result
type SimulationResponse struct {
	Summary  SimulationSummary `json:"summary"`
	Timeline []TimelineStep    `json:"timeline"`
}

// WeatherCurrentResponse represents current weather for a network location.
type WeatherCurrentResponse struct {
	NetworkID        string  `json:"network_id"`
	Lat              float64 `json:"lat"`
	Lng              float64 `json:"lng"`
	PrecipitationMMH float64 `json:"precipitation_mmh"`
	RainMMH          float64 `json:"rain_mmh"`
	TemperatureC     float64 `json:"temperature_c"`
	WeatherCode      int     `json:"weather_code"`
	ConditionLabel   string  `json:"condition_label"`
	FetchedAt        string  `json:"fetched_at"`
	Source           string  `json:"source"`
	IsCached         bool    `json:"is_cached"`
}

// ErrorResponse represents an error message returned by the API
type ErrorResponse struct {
	Error string `json:"error"`
}
