package handler

import (
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"paw-planet/server/internal/middleware"
	"paw-planet/server/internal/model"
	"paw-planet/server/internal/pkg/response"
)

type petPayload struct {
	Name            string   `json:"name" binding:"required,min=1,max=40"`
	Species         string   `json:"species" binding:"required,oneof=cat dog exotic"`
	Breed           string   `json:"breed"`
	Gender          string   `json:"gender"`
	Birthday        string   `json:"birthday"`
	AdoptedAt       string   `json:"adopted_at"`
	WeightKg        float64  `json:"weight_kg"`
	Neutered        bool     `json:"neutered"`
	Avatar          string   `json:"avatar"`
	PersonalityTags []string `json:"personality_tags"`
	Allergies       string   `json:"allergies"`
	Bio             string   `json:"bio"`
}

type healthLogPayload struct {
	LogType    string   `json:"log_type" binding:"required,oneof=weight vaccine deworming grooming"`
	Title      string   `json:"title" binding:"required,max=128"`
	ValueFloat *float64 `json:"value_float"`
	RecordedAt string   `json:"recorded_at"`
	NextDueAt  string   `json:"next_due_at"`
	Notes      string   `json:"notes"`
}

func (h *Handler) ListPets(c *gin.Context) {
	q := h.Store.DB.Model(&model.Pet{}).Preload("Owner").Order("created_at DESC")

	if c.Query("mine") == "true" {
		uid := middleware.CurrentUserID(c)
		if uid == 0 {
			response.Unauthorized(c, "查看我的宠物请先登录")
			return
		}
		q = q.Where("user_id = ?", uid)
	}
	if sp := c.Query("species"); sp != "" && sp != "all" {
		q = q.Where("species = ?", sp)
	}

	var pets []model.Pet
	if err := q.Find(&pets).Error; err != nil {
		response.InternalError(c, "查询宠物档案失败")
		return
	}
	response.OK(c, pets)
}

func (h *Handler) CreatePet(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	var req petPayload
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "请填写完整的宠物昵称与物种（cat/dog/exotic）")
		return
	}

	avatar := strings.TrimSpace(req.Avatar)
	if avatar == "" {
		switch req.Species {
		case "dog":
			avatar = "/illustrations/pet-corgi.svg"
		case "exotic":
			avatar = "/illustrations/pet-hamster.svg"
		default:
			avatar = "/illustrations/pet-cat-gold.svg"
		}
	}

	gender := req.Gender
	if gender == "" {
		gender = "unknown"
	}

	pet := model.Pet{
		UserID:          uid,
		Name:            strings.TrimSpace(req.Name),
		Species:         req.Species,
		Breed:           strings.TrimSpace(req.Breed),
		Gender:          gender,
		Birthday:        req.Birthday,
		AdoptedAt:       req.AdoptedAt,
		WeightKg:        req.WeightKg,
		Neutered:        req.Neutered,
		Avatar:          avatar,
		PersonalityTags: model.StringList(req.PersonalityTags),
		Allergies:       strings.TrimSpace(req.Allergies),
		Bio:             strings.TrimSpace(req.Bio),
	}

	if err := h.Store.DB.Create(&pet).Error; err != nil {
		response.InternalError(c, "创建宠物档案失败")
		return
	}

	if req.WeightKg > 0 {
		w := req.WeightKg
		_ = h.Store.DB.Create(&model.PetHealthLog{
			PetID:      pet.ID,
			UserID:     uid,
			LogType:    "weight",
			Title:      "建档初始体重",
			ValueFloat: &w,
			RecordedAt: time.Now(),
			Notes:      "创建宠物数字档案时自动记录",
		}).Error
	}

	response.Created(c, pet)
}

func (h *Handler) GetPet(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的宠物 ID")
		return
	}
	var pet model.Pet
	if err := h.Store.DB.Preload("Owner").First(&pet, id).Error; err != nil {
		response.NotFound(c, "未找到该宠物档案")
		return
	}
	response.OK(c, pet)
}

func (h *Handler) UpdatePet(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的宠物 ID")
		return
	}

	var pet model.Pet
	if err := h.Store.DB.First(&pet, id).Error; err != nil {
		response.NotFound(c, "未找到该宠物档案")
		return
	}
	if pet.UserID != uid {
		response.Forbidden(c, "只能编辑自己名下的宠物档案")
		return
	}

	var req petPayload
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "宠物资料格式有误")
		return
	}

	pet.Name = strings.TrimSpace(req.Name)
	pet.Species = req.Species
	pet.Breed = strings.TrimSpace(req.Breed)
	if req.Gender != "" {
		pet.Gender = req.Gender
	}
	pet.Birthday = req.Birthday
	pet.AdoptedAt = req.AdoptedAt
	pet.WeightKg = req.WeightKg
	pet.Neutered = req.Neutered
	if req.Avatar != "" {
		pet.Avatar = req.Avatar
	}
	pet.PersonalityTags = model.StringList(req.PersonalityTags)
	pet.Allergies = strings.TrimSpace(req.Allergies)
	pet.Bio = strings.TrimSpace(req.Bio)

	if err := h.Store.DB.Save(&pet).Error; err != nil {
		response.InternalError(c, "更新宠物档案失败")
		return
	}
	response.OK(c, pet)
}

func (h *Handler) DeletePet(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的宠物 ID")
		return
	}
	var pet model.Pet
	if err := h.Store.DB.First(&pet, id).Error; err != nil {
		response.NotFound(c, "宠物不存在")
		return
	}
	if pet.UserID != uid {
		response.Forbidden(c, "无权删除该宠物档案")
		return
	}
	if err := h.Store.DB.Delete(&pet).Error; err != nil {
		response.InternalError(c, "删除失败")
		return
	}
	response.OK(c, gin.H{"deleted": true})
}

func (h *Handler) GetPetTimeline(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的宠物 ID")
		return
	}

	var posts []model.Post
	err = h.Store.DB.
		Joins("JOIN post_pet_refs ON post_pet_refs.post_id = posts.id").
		Where("post_pet_refs.pet_id = ?", id).
		Preload("Author").
		Preload("LinkedPets").
		Order("posts.created_at DESC").
		Find(&posts).Error
	if err != nil {
		response.InternalError(c, "加载成长时间轴失败")
		return
	}
	response.OK(c, posts)
}

func (h *Handler) ListHealthLogs(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的宠物 ID")
		return
	}
	q := h.Store.DB.Where("pet_id = ?", id).Order("recorded_at ASC")
	if lt := c.Query("log_type"); lt != "" {
		q = q.Where("log_type = ?", lt)
	}
	var logs []model.PetHealthLog
	if err := q.Find(&logs).Error; err != nil {
		response.InternalError(c, "加载健康日志失败")
		return
	}
	response.OK(c, logs)
}

func (h *Handler) CreateHealthLog(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的宠物 ID")
		return
	}

	var pet model.Pet
	if err := h.Store.DB.First(&pet, id).Error; err != nil {
		response.NotFound(c, "宠物档案不存在")
		return
	}
	if pet.UserID != uid {
		response.Forbidden(c, "只能为自己的宠物添加健康记录")
		return
	}

	var req healthLogPayload
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "请检查健康记录类型和标题")
		return
	}

	recAt := time.Now()
	if req.RecordedAt != "" {
		if parsed, err := time.Parse("2006-01-02", req.RecordedAt); err == nil {
			recAt = parsed
		}
	}

	var nextDue *time.Time
	if req.NextDueAt != "" {
		if parsed, err := time.Parse("2006-01-02", req.NextDueAt); err == nil {
			nextDue = &parsed
		}
	}

	entry := model.PetHealthLog{
		PetID:      pet.ID,
		UserID:     uid,
		LogType:    req.LogType,
		Title:      strings.TrimSpace(req.Title),
		ValueFloat: req.ValueFloat,
		RecordedAt: recAt,
		NextDueAt:  nextDue,
		Notes:      strings.TrimSpace(req.Notes),
	}

	if err := h.Store.DB.Create(&entry).Error; err != nil {
		response.InternalError(c, "保存健康记录失败")
		return
	}

	if req.LogType == "weight" && req.ValueFloat != nil && *req.ValueFloat > 0 {
		_ = h.Store.DB.Model(&pet).Update("weight_kg", *req.ValueFloat).Error
	}

	response.Created(c, entry)
}
