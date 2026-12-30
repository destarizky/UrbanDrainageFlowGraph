package handler

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"urban-drainage-flow-graph/backend/internal/model"

	"github.com/go-chi/chi/v5"
)

type weatherStub struct {
	networkID string
	lat, lng  float64
}

func (s *weatherStub) Current(_ context.Context, networkID string, lat, lng float64) (model.WeatherCurrentResponse, error) {
	s.networkID, s.lat, s.lng = networkID, lat, lng
	return model.WeatherCurrentResponse{NetworkID: networkID, Lat: lat, Lng: lng}, nil
}

func TestGetCurrentWeatherValidatesNetworkAndCoordinates(t *testing.T) {
	h := NewHandler(map[string]model.Network{
		"demo": {ID: "demo", Center: []float64{-7.3, 112.7}},
	})
	router := chi.NewRouter()
	router.Get("/weather/current", h.GetCurrentWeather)
	cases := []struct {
		query string
		want  int
	}{
		{"", http.StatusBadRequest},
		{"?network_id=missing", http.StatusNotFound},
		{"?network_id=demo&lat=-7.3", http.StatusBadRequest},
		{"?network_id=demo&lat=91&lng=112.7", http.StatusBadRequest},
		{"?network_id=demo&lat=NaN&lng=112.7", http.StatusBadRequest},
	}
	for _, tc := range cases {
		recorder := httptest.NewRecorder()
		router.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/weather/current"+tc.query, nil))
		if recorder.Code != tc.want {
			t.Errorf("GET %s: status=%d, want %d", tc.query, recorder.Code, tc.want)
		}
	}
}

func TestGetCurrentWeatherCoordinatesAndFallback(t *testing.T) {
	stub := &weatherStub{}
	h := NewHandler(map[string]model.Network{"demo": {ID: "demo", Center: []float64{-7.3, 112.7}}})
	h.weather = stub
	router := chi.NewRouter()
	router.Get("/weather/current", h.GetCurrentWeather)

	for _, tc := range []struct {
		query            string
		wantLat, wantLng float64
		wantID           string
	}{
		{"?lat=-6.2&lng=106.8", -6.2, 106.8, ""},
		{"?network_id=missing&lat=-6.2&lng=106.8", -6.2, 106.8, "missing"},
		{"?network_id=demo", -7.3, 112.7, "demo"},
	} {
		recorder := httptest.NewRecorder()
		router.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/weather/current"+tc.query, nil))
		if recorder.Code != http.StatusOK {
			t.Fatalf("GET %s status=%d", tc.query, recorder.Code)
		}
		var got model.WeatherCurrentResponse
		if err := json.Unmarshal(recorder.Body.Bytes(), &got); err != nil {
			t.Fatal(err)
		}
		if got.Lat != tc.wantLat || got.Lng != tc.wantLng || stub.networkID != tc.wantID {
			t.Errorf("GET %s got (%v,%v,%q)", tc.query, got.Lat, got.Lng, stub.networkID)
		}
	}
}
