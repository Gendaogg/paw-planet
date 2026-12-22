package config

import (
	"os"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	Port          string
	AppEnv        string
	CORSOrigins   []string
	MySQLDSN      string
	RedisAddr     string
	RedisPassword string
	JWTSecret     string
	UploadDir     string
	PublicBaseURL string
	AIAPIBase     string
	AIAPIKey      string
	AIModel       string
}

func Load() *Config {
	_ = godotenv.Load()

	originsRaw := getEnv("CORS_ORIGINS", "http://localhost:5178,http://127.0.0.1:5178")
	var origins []string
	for _, o := range strings.Split(originsRaw, ",") {
		trimmed := strings.TrimSpace(o)
		if trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	return &Config{
		Port:          getEnv("PORT", "8088"),
		AppEnv:        getEnv("APP_ENV", "development"),
		CORSOrigins:   origins,
		MySQLDSN:      getEnv("MYSQL_DSN", "paw_user:paw_pass@tcp(127.0.0.1:3307)/paw_planet?charset=utf8mb4&parseTime=True&loc=Local"),
		RedisAddr:     getEnv("REDIS_ADDR", "127.0.0.1:6380"),
		RedisPassword: getEnv("REDIS_PASSWORD", ""),
		JWTSecret:     getEnv("JWT_SECRET", "paw-planet-dev-secret-change-in-production"),
		UploadDir:     getEnv("UPLOAD_DIR", "./uploads"),
		PublicBaseURL: getEnv("PUBLIC_BASE_URL", "http://localhost:8088"),
		AIAPIBase:     getEnv("AI_API_BASE", ""),
		AIAPIKey:      getEnv("AI_API_KEY", ""),
		AIModel:       getEnv("AI_MODEL", "gpt-4o-mini"),
	}
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
