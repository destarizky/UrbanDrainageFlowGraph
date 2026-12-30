package weather

import (
	"context"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"
)

func TestConditionLabel(t *testing.T) {
	cases := []struct {
		code int
		want string
	}{
		{0, "Cerah"}, {1, "Berawan"}, {3, "Berawan"}, {51, "Gerimis"}, {57, "Gerimis"},
		{61, "Hujan Ringan"}, {63, "Hujan Sedang"}, {65, "Hujan Lebat"},
		{80, "Hujan Lokal"}, {82, "Hujan Lokal"}, {95, "Hujan Petir"}, {99, "Hujan Petir"}, {45, "Kondisi Lain"},
	}
	for _, tc := range cases {
		if got := ConditionLabel(tc.code); got != tc.want {
			t.Errorf("ConditionLabel(%d) = %q, want %q", tc.code, got, tc.want)
		}
	}
}

func TestCurrentCachesByCoordinates(t *testing.T) {
	var requests atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		requests.Add(1)
		if r.URL.Query().Get("current") != "precipitation,rain,weather_code,temperature_2m" {
			t.Errorf("unexpected current fields: %s", r.URL.Query().Get("current"))
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"current":{"time":"2026-12-25T10:00","precipitation":2.5,"rain":2.1,"weather_code":61,"temperature_2m":29.5}}`))
	}))
	defer server.Close()

	service := NewService()
	service.endpoint = server.URL
	service.client = server.Client()
	first, err := service.Current(context.Background(), "area-a", -7.3, 112.7)
	if err != nil {
		t.Fatal(err)
	}
	second, err := service.Current(context.Background(), "area-b", -7.3, 112.7)
	if err != nil {
		t.Fatal(err)
	}
	if requests.Load() != 1 {
		t.Fatalf("upstream calls = %d, want 1", requests.Load())
	}
	if first.ConditionLabel != "Hujan Ringan" || first.PrecipitationMMH != 2.5 || first.IsCached || first.Lat != -7.3 || first.Lng != 112.7 || first.Source != "Open-Meteo" || first.FetchedAt == "" || second.NetworkID != "area-b" || !second.IsCached {
		t.Fatalf("unexpected weather responses: first=%+v second=%+v", first, second)
	}
}

func TestCurrentDoesNotCacheUpstreamErrors(t *testing.T) {
	var requests atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		requests.Add(1)
		http.Error(w, "upstream unavailable", http.StatusServiceUnavailable)
	}))
	defer server.Close()

	service := NewService()
	service.endpoint = server.URL
	service.client = server.Client()
	for range 2 {
		if _, err := service.Current(context.Background(), "area-a", -7.3, 112.7); err == nil {
			t.Fatal("expected upstream error")
		}
	}
	if requests.Load() != 2 {
		t.Fatalf("upstream calls = %d, want 2 after uncached errors", requests.Load())
	}
}

func TestNewServiceUsesFiveSecondTimeout(t *testing.T) {
	if got := NewService().client.Timeout; got != 5*time.Second {
		t.Fatalf("client timeout = %s, want 5s", got)
	}
}
