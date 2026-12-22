package handler

import (
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"paw-planet/server/internal/middleware"
	"paw-planet/server/internal/model"
	"paw-planet/server/internal/pkg/response"
)

type createPostReq struct {
	Type       string            `json:"type" binding:"required,oneof=daily qa review"`
	Species    string            `json:"species"`
	Title      string            `json:"title" binding:"required,min=2,max=160"`
	Content    string            `json:"content" binding:"required,min=2"`
	Media      []model.MediaItem `json:"media"`
	Tags       []string          `json:"tags"`
	City       string            `json:"city"`
	PetIDs     []uint            `json:"pet_ids"`
	ReviewMeta model.JSONMap     `json:"review_meta"`
	QAMeta     model.JSONMap     `json:"qa_meta"`
}

type createCommentReq struct {
	Content  string `json:"content" binding:"required,min=1,max=1000"`
	ParentID *uint  `json:"parent_id"`
}

func (h *Handler) ListPosts(c *gin.Context) {
	limit := 20
	if l, err := strconv.Atoi(c.Query("limit")); err == nil && l > 0 && l <= 50 {
		limit = l
	}

	db := h.Store.DB.Model(&model.Post{})

	if pt := c.Query("type"); pt != "" && pt != "all" {
		db = db.Where("type = ?", pt)
	}
	if sp := c.Query("species"); sp != "" && sp != "all" {
		db = db.Where("species = ?", sp)
	}
	if city := strings.TrimSpace(c.Query("city")); city != "" {
		db = db.Where("city = ?", city)
	}
	if q := strings.TrimSpace(c.Query("q")); q != "" {
		like := "%" + q + "%"
		db = db.Where("title LIKE ? OR content LIKE ? OR tags LIKE ?", like, like, like)
	}
	if tag := strings.TrimSpace(c.Query("tag")); tag != "" {
		db = db.Where("tags LIKE ?", "%"+tag+"%")
	}

	var total int64
	db.Count(&total)

	if cursorStr := c.Query("cursor"); cursorStr != "" {
		if cid, err := strconv.Atoi(cursorStr); err == nil && cid > 0 {
			db = db.Where("id < ?", cid)
		}
	}

	var posts []model.Post
	if err := db.Preload("Author").Preload("LinkedPets").Order("id DESC").Limit(limit + 1).Find(&posts).Error; err != nil {
		response.InternalError(c, "获取动态列表失败")
		return
	}

	hasMore := false
	nextCursor := ""
	if len(posts) > limit {
		hasMore = true
		posts = posts[:limit]
	}
	if len(posts) > 0 && hasMore {
		nextCursor = strconv.Itoa(int(posts[len(posts)-1].ID))
	}

	h.hydratePostFlags(c, posts)

	response.OK(c, response.CursorPage[model.Post]{
		Items:      posts,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		Total:      total,
	})
}

func (h *Handler) CreatePost(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	var req createPostReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "请填写标题、正文并选择正确的帖子类型（daily/qa/review）")
		return
	}

	species := req.Species
	if species == "" {
		species = "all"
	}

	var linkedPets []model.Pet
	if len(req.PetIDs) > 0 {
		h.Store.DB.Where("id IN ? AND user_id = ?", req.PetIDs, uid).Find(&linkedPets)
	}

	post := model.Post{
		UserID:     uid,
		Type:       req.Type,
		Species:    species,
		Title:      strings.TrimSpace(req.Title),
		Content:    strings.TrimSpace(req.Content),
		Media:      model.MediaList(req.Media),
		Tags:       model.StringList(req.Tags),
		City:       strings.TrimSpace(req.City),
		ReviewMeta: req.ReviewMeta,
		QAMeta:     req.QAMeta,
		LinkedPets: linkedPets,
	}

	if err := h.Store.DB.Create(&post).Error; err != nil {
		response.InternalError(c, "发布失败")
		return
	}
	h.Store.DB.Preload("Author").Preload("LinkedPets").First(&post, post.ID)
	response.Created(c, post)
}

func (h *Handler) GetPost(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的帖子 ID")
		return
	}
	var post model.Post
	if err := h.Store.DB.Preload("Author").Preload("LinkedPets").First(&post, id).Error; err != nil {
		response.NotFound(c, "帖子不存在")
		return
	}
	slice := []model.Post{post}
	h.hydratePostFlags(c, slice)
	response.OK(c, slice[0])
}

func (h *Handler) ToggleLike(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的帖子 ID")
		return
	}

	var post model.Post
	if err := h.Store.DB.First(&post, id).Error; err != nil {
		response.NotFound(c, "帖子不存在")
		return
	}

	var existing model.PostLike
	liked := false
	if err := h.Store.DB.Where("post_id = ? AND user_id = ?", post.ID, uid).First(&existing).Error; err == nil {
		h.Store.DB.Delete(&existing)
		h.Store.DB.Model(&post).UpdateColumn("like_count", gorm.Expr("GREATEST(like_count - 1, 0)"))
		liked = false
	} else {
		h.Store.DB.Create(&model.PostLike{PostID: post.ID, UserID: uid})
		h.Store.DB.Model(&post).UpdateColumn("like_count", gorm.Expr("like_count + 1"))
		liked = true
	}

	h.Store.DB.First(&post, id)
	response.OK(c, gin.H{"liked": liked, "like_count": post.LikeCount})
}

func (h *Handler) ToggleBookmark(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的帖子 ID")
		return
	}

	var post model.Post
	if err := h.Store.DB.First(&post, id).Error; err != nil {
		response.NotFound(c, "帖子不存在")
		return
	}

	var existing model.PostBookmark
	bookmarked := false
	if err := h.Store.DB.Where("post_id = ? AND user_id = ?", post.ID, uid).First(&existing).Error; err == nil {
		h.Store.DB.Delete(&existing)
		h.Store.DB.Model(&post).UpdateColumn("bookmark_count", gorm.Expr("GREATEST(bookmark_count - 1, 0)"))
		bookmarked = false
	} else {
		h.Store.DB.Create(&model.PostBookmark{PostID: post.ID, UserID: uid})
		h.Store.DB.Model(&post).UpdateColumn("bookmark_count", gorm.Expr("bookmark_count + 1"))
		bookmarked = true
	}

	h.Store.DB.First(&post, id)
	response.OK(c, gin.H{"bookmarked": bookmarked, "bookmark_count": post.BookmarkCount})
}

func (h *Handler) ListComments(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的帖子 ID")
		return
	}
	var comments []model.Comment
	if err := h.Store.DB.Preload("Author").Where("post_id = ?", id).Order("is_accepted DESC, created_at ASC").Find(&comments).Error; err != nil {
		response.InternalError(c, "获取评论失败")
		return
	}
	response.OK(c, comments)
}

func (h *Handler) CreateComment(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.BadRequest(c, "无效的帖子 ID")
		return
	}

	var post model.Post
	if err := h.Store.DB.First(&post, id).Error; err != nil {
		response.NotFound(c, "帖子不存在")
		return
	}

	var req createCommentReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "评论内容不能为空")
		return
	}

	comment := model.Comment{
		PostID:   post.ID,
		UserID:   uid,
		ParentID: req.ParentID,
		Content:  strings.TrimSpace(req.Content),
	}
	if err := h.Store.DB.Create(&comment).Error; err != nil {
		response.InternalError(c, "发表评论失败")
		return
	}
	h.Store.DB.Model(&post).UpdateColumn("comment_count", gorm.Expr("comment_count + 1"))
	h.Store.DB.Preload("Author").First(&comment, comment.ID)
	response.Created(c, comment)
}

func (h *Handler) AcceptComment(c *gin.Context) {
	uid := middleware.CurrentUserID(c)
	postID, err1 := strconv.Atoi(c.Param("id"))
	commentID, err2 := strconv.Atoi(c.Param("commentId"))
	if err1 != nil || err2 != nil {
		response.BadRequest(c, "参数无效")
		return
	}

	var post model.Post
	if err := h.Store.DB.First(&post, postID).Error; err != nil {
		response.NotFound(c, "帖子不存在")
		return
	}
	if post.UserID != uid {
		response.Forbidden(c, "只有提问者可以采纳最佳回答")
		return
	}

	h.Store.DB.Model(&model.Comment{}).Where("post_id = ?", post.ID).Update("is_accepted", false)
	h.Store.DB.Model(&model.Comment{}).Where("id = ? AND post_id = ?", commentID, post.ID).Update("is_accepted", true)

	if post.QAMeta == nil {
		post.QAMeta = model.JSONMap{}
	}
	post.QAMeta["solved"] = true
	post.QAMeta["accepted_comment_id"] = commentID
	h.Store.DB.Save(&post)

	response.OK(c, gin.H{"accepted_comment_id": commentID, "solved": true})
}

func (h *Handler) hydratePostFlags(c *gin.Context, posts []model.Post) {
	uid := middleware.CurrentUserID(c)
	if uid == 0 || len(posts) == 0 {
		return
	}
	ids := make([]uint, 0, len(posts))
	for _, p := range posts {
		ids = append(ids, p.ID)
	}

	var likes []model.PostLike
	h.Store.DB.Where("user_id = ? AND post_id IN ?", uid, ids).Find(&likes)
	likeSet := make(map[uint]bool, len(likes))
	for _, l := range likes {
		likeSet[l.PostID] = true
	}

	var bookmarks []model.PostBookmark
	h.Store.DB.Where("user_id = ? AND post_id IN ?", uid, ids).Find(&bookmarks)
	bmSet := make(map[uint]bool, len(bookmarks))
	for _, b := range bookmarks {
		bmSet[b.PostID] = true
	}

	for i := range posts {
		posts[i].LikedByMe = likeSet[posts[i].ID]
		posts[i].BookmarkedBy = bmSet[posts[i].ID]
	}
}
