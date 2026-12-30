package weather

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"
	"urban-drainage-flow-graph/backend/internal/model"
)

const (
	openMeteoURL = "https://api.open-meteo.com/v1/forecast"
	cacheTTL     = 5 * time.Minute
)

type currentWeather struct {
	Time          string  `json:"time"`
	Precipitation float64 `json:"precipitation"`
	Rain          float64 `json:"rain"`
	WeatherCode   int     `json:"weather_code"`
	Temperature   float64 `json:"temperature_2m"`
}

type forecastResponse struct {
	Current currentWeather `json:"current"`
}

type cacheEntry struct {
	value     model.WeatherCurrentResponse
	expiresAt time.Time
}

// Service fetches Open-Meteo current conditions and caches results by coordinate.
type Service struct {
	client   *http.Client
	endpoint string
	mu       sync.RWMutex
	cache    map[string]cacheEntry
}

func NewService() *Service {
	return &Service{
		client:   &http.Client{Timeout: 5 * time.Second},
		endpoint: openMeteoURL,
		cache:    make(map[string]cacheEntry),
	}
}

func (s *Service) Current(ctx context.Context, networkID string, lat, lng float64) (model.WeatherCurrentResponse, error) {
	key := strconv.FormatFloat(lat, 'f', -1, 64) + "," + strconv.FormatFloat(lng, 'f', -1, 64)
	now := time.Now()

	s.mu.RLock()
	entry, ok := s.cache[key]
	s.mu.RUnlock()
	if ok && now.Before(entry.expiresAt) {
		result := entry.value
		result.NetworkID = networkID
		result.IsCached = true
		return result, nil
	}

	query := url.Values{
		"latitude":  {strconv.FormatFloat(lat, 'f', -1, 64)},
		"longitude": {strconv.FormatFloat(lng, 'f', -1, 64)},
		"current":   {"precipitation,rain,weather_code,temperature_2m"},
		"timezone":  {"auto"},
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, s.endpoint+"?"+query.Encode(), nil)
	if err != nil {
		return model.WeatherCurrentResponse{}, err
	}
	resp, err := s.client.Do(req)
	if err != nil {
		return model.WeatherCurrentResponse{}, err
	}
	defer resp.Body.Close()
	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		return model.WeatherCurrentResponse{}, fmt.Errorf("Open-Meteo returned %s", resp.Status)
	}

	var forecast forecastResponse
	if err := json.NewDecoder(http.MaxBytesReader(nil, resp.Body, 1<<20)).Decode(&forecast); err != nil {
		return model.WeatherCurrentResponse{}, err
	}
	if strings.TrimSpace(forecast.Current.Time) == "" {
		return model.WeatherCurrentResponse{}, errors.New("Open-Meteo response has no current weather")
	}

	result := model.WeatherCurrentResponse{
		NetworkID:        networkID,
		Lat:              lat,
		Lng:              lng,
		PrecipitationMMH: forecast.Current.Precipitation,
		RainMMH:          forecast.Current.Rain,
		TemperatureC:     forecast.Current.Temperature,
		WeatherCode:      forecast.Current.WeatherCode,
		ConditionLabel:   ConditionLabel(forecast.Current.WeatherCode),
		FetchedAt:        time.Now().Format(time.RFC3339),
		Source:           "Open-Meteo",
		IsCached:         false,
	}

	s.mu.Lock()
	for cachedKey, cached := range s.cache {
		if !now.Before(cached.expiresAt) {
			delete(s.cache, cachedKey)
		}
	}
	s.cache[key] = cacheEntry{value: result, expiresAt: time.Now().Add(cacheTTL)}
	s.mu.Unlock()
	return result, nil
}

func ConditionLabel(code int) string {
	switch {
	case code == 0:
		return "Cerah"
	case code >= 1 && code <= 3:
		return "Berawan"
	case code >= 51 && code <= 57:
		return "Gerimis"
	case code >= 61 && code <= 62:
		return "Hujan Ringan"
	case code >= 63 && code <= 64:
		return "Hujan Sedang"
	case code == 65:
		return "Hujan Lebat"
	case code >= 80 && code <= 82:
		return "Hujan Lokal"
	case code >= 95 && code <= 99:
		return "Hujan Petir"
	default:
		return "Kondisi Lain"
	}
}
