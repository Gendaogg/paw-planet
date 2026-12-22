package handler

import (
	"strings"

	"github.com/gin-gonic/gin"

	"paw-planet/server/internal/middleware"
	"paw-planet/server/internal/model"
	"paw-planet/server/internal/pkg/response"
)

type createPoiReq struct {
	Name        string   `json:"name" binding:"required,min=2,max=128"`
	Category    string   `json:"category" binding:"required,oneof=restaurant park hospital grooming"`
	City        string   `json:"city" binding:"required"`
	Address     string   `json:"address" binding:"required"`
	Lat         float64  `json:"lat"`
	Lng         float64  `json:"lng"`
	PetRules    []string `json:"pet_rules"`
	OpenHours   string   `json:"open_hours"`
	Description string   `json:"description"`
}

func (h *Handler) ListPois(c *gin.Context) {
	q := h.Store.DB.Model(&model.MapPoi{}).Order("rating DESC, id DESC")

	if cat := c.Query("category"); cat != "" && cat != "all" {
		q = q.Where("category = ?", cat)
	}
	if city := strings.TrimSpace(c.Query("city")); city != "" && city != "全部城市" {
		q = q.Where("city = ?", city)
	}
	if kw := strings.TrimSpace(c.Query("q")); kw != "" {
		like := "%" + kw + "%"
		q = q.Where("name LIKE ? OR address LIKE ? OR description LIKE ?", like, like, like)
	}

	var pois []model.MapPoi
	if err := q.Find(&pois).Error; err != nil {
		response.InternalError(c, "查询宠物友好地点失败")
		return
	}
	response.OK(c, pois)
}

func (h *Handler) CreatePoi(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	var req createPoiReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "请完整填写地点名称、分类、城市与地址")
		return
	}

	poi := model.MapPoi{
		CreatorID:   uid,
		Name:        strings.TrimSpace(req.Name),
		Category:    req.Category,
		City:        strings.TrimSpace(req.City),
		Address:     strings.TrimSpace(req.Address),
		Lat:         req.Lat,
		Lng:         req.Lng,
		PetRules:    model.StringList(req.PetRules),
		OpenHours:   strings.TrimSpace(req.OpenHours),
		Rating:      5.0,
		ReviewCount: 1,
		CoverURL:    "/illustrations/post-corgi-park.svg",
		Description: strings.TrimSpace(req.Description),
	}

	if err := h.Store.DB.Create(&poi).Error; err != nil {
		response.InternalError(c, "上报地点失败")
		return
	}
	response.Created(c, poi)
}
