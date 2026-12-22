package handler

import (
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"paw-planet/server/internal/middleware"
	"paw-planet/server/internal/model"
	"paw-planet/server/internal/pkg/response"
)

type createHelpOrderReq struct {
	OrderType   string            `json:"order_type" binding:"required,oneof=adoption lost_pet pet_sitting"`
	PetID       *uint             `json:"pet_id"`
	Title       string            `json:"title" binding:"required,min=4,max=160"`
	Description string            `json:"description" binding:"required,min=6"`
	City        string            `json:"city" binding:"required"`
	District    string            `json:"district"`
	Lat         float64           `json:"lat"`
	Lng         float64           `json:"lng"`
	Extra       model.JSONMap     `json:"extra"`
	Media       []model.MediaItem `json:"media"`
}

type updateHelpStatusReq struct {
	Status string `json:"status" binding:"required,oneof=open negotiating confirmed in_progress completed closed"`
}

type createHelpRecordReq struct {
	RecordType string            `json:"record_type" binding:"required,oneof=adoption_apply lost_clue sitting_checkin review"`
	Content    string            `json:"content" binding:"required,min=2"`
	Checklist  []string          `json:"checklist"`
	Media      []model.MediaItem `json:"media"`
}

func (h *Handler) ListHelpOrders(c *gin.Context) {
	q := h.Store.DB.Model(&model.HelpOrder{}).Preload("Author").Preload("Pet").Order("created_at DESC")

	if ot := c.Query("order_type"); ot != "" && ot != "all" {
		q = q.Where("order_type = ?", ot)
	}
	if status := c.Query("status"); status != "" && status != "all" {
		q = q.Where("status = ?", status)
	}
	if city := strings.TrimSpace(c.Query("city")); city != "" && city != "全部城市" {
		q = q.Where("city = ?", city)
	}

	var orders []model.HelpOrder
	if err := q.Find(&orders).Error; err != nil {
		response.InternalError(c, "加载公益与互助列表失败")
		return
	}
	response.OK(c, orders)
}

func (h *Handler) CreateHelpOrder(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	var req createHelpOrderReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "请检查发布信息，标题不少于 4 字，描述不少于 6 字")
		return
	}

	hint := "默认隐藏手机号，请通过站内提交记录或私信联系"
	if req.OrderType == "lost_pet" {
		hint = "发现线索请点击下方「上报目击线索」实时通知失主"
	}

	media := model.MediaList(req.Media)
	if len(media) == 0 {
		media = model.MediaList{{URL: "/illustrations/post-qa-kitten.svg", Type: "image"}}
	}

	order := model.HelpOrder{
		UserID:      uid,
		PetID:       req.PetID,
		OrderType:   req.OrderType,
		Status:      "open",
		Title:       strings.TrimSpace(req.Title),
		Description: strings.TrimSpace(req.Description),
		City:        strings.TrimSpace(req.City),
		District:    strings.TrimSpace(req.District),
		Lat:         req.Lat,
		Lng:         req.Lng,
		ContactHint: hint,
		Extra:       req.Extra,
		Media:       media,
	}

	if err := h.Store.DB.Create(&order).Error; err != nil {
		response.InternalError(c, "发布失败")
		return
	}
	h.Store.DB.Preload("Author").Preload("Pet").First(&order, order.ID)
	response.Created(c, order)
}

func (h *Handler) UpdateHelpStatus(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的互助单 ID")
		return
	}

	var order model.HelpOrder
	if err := h.Store.DB.First(&order, id).Error; err != nil {
		response.NotFound(c, "未找到该互助单")
		return
	}
	if order.UserID != uid {
		response.Forbidden(c, "仅发布者可更新流转状态")
		return
	}

	var req updateHelpStatusReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "无效的目标状态")
		return
	}

	order.Status = req.Status
	if err := h.Store.DB.Save(&order).Error; err != nil {
		response.InternalError(c, "状态更新失败")
		return
	}
	response.OK(c, order)
}

func (h *Handler) ListHelpRecords(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的互助单 ID")
		return
	}
	var records []model.HelpRecord
	if err := h.Store.DB.Preload("Author").Where("order_id = ?", id).Order("created_at DESC").Find(&records).Error; err != nil {
		response.InternalError(c, "获取互动记录失败")
		return
	}
	response.OK(c, records)
}

func (h *Handler) CreateHelpRecord(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的互助单 ID")
		return
	}

	var order model.HelpOrder
	if err := h.Store.DB.First(&order, id).Error; err != nil {
		response.NotFound(c, "互助单不存在")
		return
	}

	var req createHelpRecordReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "请填写有效内容")
		return
	}

	rec := model.HelpRecord{
		OrderID:    order.ID,
		UserID:     uid,
		RecordType: req.RecordType,
		Content:    strings.TrimSpace(req.Content),
		Checklist:  model.StringList(req.Checklist),
		Media:      model.MediaList(req.Media),
	}
	if err := h.Store.DB.Create(&rec).Error; err != nil {
		response.InternalError(c, "提交记录失败")
		return
	}

	// Auto advance sitting status when a check-in is submitted
	if req.RecordType == "sitting_checkin" && (order.Status == "confirmed" || order.Status == "open") {
		h.Store.DB.Model(&order).Update("status", "in_progress")
	}

	h.Store.DB.Preload("Author").First(&rec, rec.ID)
	response.Created(c, rec)
}
