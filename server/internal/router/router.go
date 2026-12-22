package router

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"paw-planet/server/docs"
	"paw-planet/server/internal/config"
	"paw-planet/server/internal/database"
	"paw-planet/server/internal/handler"
	"paw-planet/server/internal/middleware"
)

func New(cfg *config.Config, store *database.Store) *gin.Engine {
	if cfg.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	r.Use(middleware.RequestID())
	r.Use(middleware.CORS(cfg.CORSOrigins))

	// Local static uploads (swappable to OSS/CDN in production)
	r.Static("/uploads", cfg.UploadDir)

	// OpenAPI 3.0.3 specs & interactive Swagger UI (CORS open for automated test platforms)
	serveOpenAPIJSON := func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Data(http.StatusOK, "application/json; charset=utf-8", docs.OpenAPIJSON)
	}
	serveOpenAPIYAML := func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Data(http.StatusOK, "application/yaml; charset=utf-8", docs.OpenAPIYAML)
	}
	r.GET("/openapi.json", serveOpenAPIJSON)
	r.GET("/openapi.yaml", serveOpenAPIYAML)
	r.GET("/docs", func(c *gin.Context) {
		c.Data(http.StatusOK, "text/html; charset=utf-8", []byte(docs.SwaggerUIHTML))
	})

	h := handler.New(cfg, store)

	v1 := r.Group("/api/v1")
	{
		v1.GET("/health", h.Health)
		v1.GET("/openapi.json", serveOpenAPIJSON)
		v1.GET("/openapi.yaml", serveOpenAPIYAML)

		// Auth (Multi-end dual JWT)
		auth := v1.Group("/auth")
		{
			auth.POST("/register", h.Register)
			auth.POST("/login", h.Login)
			auth.POST("/refresh", h.RefreshToken)
			auth.GET("/me", middleware.AuthRequired(cfg.JWTSecret), h.Me)
		}

		// Pets & Digital Health Profile
		pets := v1.Group("/pets")
		{
			pets.GET("", middleware.OptionalAuth(cfg.JWTSecret), h.ListPets)
			pets.GET("/:id", h.GetPet)
			pets.GET("/:id/timeline", h.GetPetTimeline)
			pets.GET("/:id/health-logs", h.ListHealthLogs)

			petsAuthed := pets.Group("", middleware.AuthRequired(cfg.JWTSecret))
			{
				petsAuthed.POST("", h.CreatePet)
				petsAuthed.PUT("/:id", h.UpdatePet)
				petsAuthed.DELETE("/:id", h.DeletePet)
				petsAuthed.POST("/:id/health-logs", h.CreateHealthLog)
			}
		}

		// Posts (Daily + QA + Review polymorphic feed)
		posts := v1.Group("/posts")
		{
			posts.GET("", middleware.OptionalAuth(cfg.JWTSecret), h.ListPosts)
			posts.GET("/:id", middleware.OptionalAuth(cfg.JWTSecret), h.GetPost)
			posts.GET("/:id/comments", h.ListComments)

			postsAuthed := posts.Group("", middleware.AuthRequired(cfg.JWTSecret))
			{
				postsAuthed.POST("", h.CreatePost)
				postsAuthed.POST("/:id/like", h.ToggleLike)
				postsAuthed.POST("/:id/bookmark", h.ToggleBookmark)
				postsAuthed.POST("/:id/comments", h.CreateComment)
				postsAuthed.POST("/:id/comments/:commentId/accept", h.AcceptComment)
			}
		}

		// LBS Pet-Friendly Map POIs
		mapGroup := v1.Group("/map")
		{
			mapGroup.GET("/pois", h.ListPois)
			mapGroup.POST("/pois", middleware.AuthRequired(cfg.JWTSecret), h.CreatePoi)
		}

		// Adoption / Lost Pet / Mutual Pet-Sitting
		help := v1.Group("/help")
		{
			help.GET("/orders", h.ListHelpOrders)
			help.GET("/orders/:id/records", h.ListHelpRecords)

			helpAuthed := help.Group("", middleware.AuthRequired(cfg.JWTSecret))
			{
				helpAuthed.POST("/orders", h.CreateHelpOrder)
				helpAuthed.PATCH("/orders/:id/status", h.UpdateHelpStatus)
				helpAuthed.POST("/orders/:id/records", h.CreateHelpRecord)
			}
		}

		// Context-aware AI Assistant & Uploads
		v1.POST("/ai/advisor", middleware.OptionalAuth(cfg.JWTSecret), h.AIAdvisor)
		v1.POST("/uploads", middleware.AuthRequired(cfg.JWTSecret), h.UploadFile)
	}

	return r
}
