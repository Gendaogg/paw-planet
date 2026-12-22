package main

import (
	"log"

	"paw-planet/server/internal/config"
	"paw-planet/server/internal/database"
	"paw-planet/server/internal/router"
)

func main() {
	cfg := config.Load()

	store, err := database.Init(cfg)
	if err != nil {
		log.Fatalf("[startup] database init failed: %v", err)
	}

	database.SeedIfEmpty(store.DB)

	r := router.New(cfg, store)
	addr := ":" + cfg.Port
	log.Printf("[startup] 毛孩子星球 API 服务已启动: http://localhost%s/api/v1/health", addr)
	if err := r.Run(addr); err != nil {
		log.Fatalf("[startup] server stopped: %v", err)
	}
}
