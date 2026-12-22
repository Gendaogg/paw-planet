package handler

import (
	"context"
	"time"

	"github.com/gin-gonic/gin"

	"paw-planet/server/internal/config"
	"paw-planet/server/internal/database"
	"paw-planet/server/internal/pkg/response"
)

type Handler struct {
	Cfg   *config.Config
	Store *database.Store
}

func New(cfg *config.Config, store *database.Store) *Handler {
	return &Handler{Cfg: cfg, Store: store}
}

func (h *Handler) Health(c *gin.Context) {
	mysqlStatus := "ok"
	if sqlDB, err := h.Store.DB.DB(); err != nil || sqlDB.Ping() != nil {
		mysqlStatus = "down"
	}

	redisStatus := "ok"
	ctx, cancel := context.WithTimeout(c.Request.Context(), time.Second)
	defer cancel()
	if h.Store.Redis == nil || h.Store.Redis.Ping(ctx).Err() != nil {
		redisStatus = "degraded"
	}

	response.OK(c, gin.H{
		"service": "paw-planet-api",
		"brand":   "毛孩子星球",
		"version": "v1.0.0",
		"mysql":   mysqlStatus,
		"redis":   redisStatus,
		"time":    time.Now().Format(time.RFC3339),
	})
}
