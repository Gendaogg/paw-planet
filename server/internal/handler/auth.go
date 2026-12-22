package handler

import (
	"strings"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"

	"paw-planet/server/internal/middleware"
	"paw-planet/server/internal/model"
	jwtutil "paw-planet/server/internal/pkg/jwt"
	"paw-planet/server/internal/pkg/response"
)

type registerReq struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6,max=64"`
	Nickname string `json:"nickname" binding:"required,min=2,max=32"`
	City     string `json:"city"`
}

type loginReq struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type refreshReq struct {
	RefreshToken string `json:"refresh_token" binding:"required"`
}

func (h *Handler) Register(c *gin.Context) {
	var req registerReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "请检查注册信息：邮箱格式需正确，密码至少 6 位，昵称至少 2 字")
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))

	var exists int64
	h.Store.DB.Model(&model.User{}).Where("email = ?", email).Count(&exists)
	if exists > 0 {
		response.BadRequest(c, "该邮箱已注册，请直接登录")
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		response.InternalError(c, "密码加密失败")
		return
	}

	city := strings.TrimSpace(req.City)
	if city == "" {
		city = "上海"
	}

	user := model.User{
		Email:        email,
		Nickname:     strings.TrimSpace(req.Nickname),
		Avatar:       "/illustrations/avatar-su.svg",
		Bio:          "刚登陆毛孩子星球的新成员",
		City:         city,
		Badges:       model.StringList{"新居民"},
		Role:         "user",
		PasswordHash: string(hash),
	}

	if err := h.Store.DB.Create(&user).Error; err != nil {
		response.InternalError(c, "创建账号失败")
		return
	}

	_ = h.Store.DB.Create(&model.UserIdentity{
		UserID:      user.ID,
		Provider:    "email",
		ProviderUID: email,
	}).Error

	tokens, err := jwtutil.GeneratePair(h.Cfg.JWTSecret, user.ID, user.Role)
	if err != nil {
		response.InternalError(c, "签发令牌失败")
		return
	}

	response.Created(c, gin.H{
		"user":   user,
		"tokens": tokens,
	})
}

func (h *Handler) Login(c *gin.Context) {
	var req loginReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "请输入正确的邮箱和密码")
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))

	var user model.User
	if err := h.Store.DB.Preload("Pets").Where("email = ?", email).First(&user).Error; err != nil {
		response.Unauthorized(c, "邮箱或密码不正确")
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		response.Unauthorized(c, "邮箱或密码不正确")
		return
	}

	tokens, err := jwtutil.GeneratePair(h.Cfg.JWTSecret, user.ID, user.Role)
	if err != nil {
		response.InternalError(c, "签发令牌失败")
		return
	}

	response.OK(c, gin.H{
		"user":   user,
		"tokens": tokens,
	})
}

func (h *Handler) RefreshToken(c *gin.Context) {
	var req refreshReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "缺少 refresh_token")
		return
	}

	claims, err := jwtutil.Parse(h.Cfg.JWTSecret, req.RefreshToken, jwtutil.TokenTypeRefresh)
	if err != nil {
		response.Unauthorized(c, "刷新令牌无效或已过期，请重新登录")
		return
	}

	var user model.User
	if err := h.Store.DB.First(&user, claims.UserID).Error; err != nil {
		response.Unauthorized(c, "用户不存在")
		return
	}

	tokens, err := jwtutil.GeneratePair(h.Cfg.JWTSecret, user.ID, user.Role)
	if err != nil {
		response.InternalError(c, "签发新令牌失败")
		return
	}

	response.OK(c, gin.H{"tokens": tokens})
}

func (h *Handler) Me(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	var user model.User
	if err := h.Store.DB.Preload("Pets").First(&user, uid).Error; err != nil {
		response.NotFound(c, "用户不存在")
		return
	}
	response.OK(c, user)
}
