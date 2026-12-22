package model

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"time"
)

// --- Reusable JSON column types (MySQL utf8mb4 safe & multi-end clean JSON) ---

type StringList []string

func (s StringList) Value() (driver.Value, error) {
	if s == nil {
		return "[]", nil
	}
	b, err := json.Marshal(s)
	return string(b), err
}

func (s *StringList) Scan(value any) error {
	if value == nil {
		*s = StringList{}
		return nil
	}
	var bytes []byte
	switch v := value.(type) {
	case []byte:
		bytes = v
	case string:
		bytes = []byte(v)
	default:
		return errors.New("unsupported type for StringList")
	}
	if len(bytes) == 0 {
		*s = StringList{}
		return nil
	}
	return json.Unmarshal(bytes, s)
}

type MediaItem struct {
	URL  string `json:"url"`
	Type string `json:"type"` // image | video
}

type MediaList []MediaItem

func (m MediaList) Value() (driver.Value, error) {
	if m == nil {
		return "[]", nil
	}
	b, err := json.Marshal(m)
	return string(b), err
}

func (m *MediaList) Scan(value any) error {
	if value == nil {
		*m = MediaList{}
		return nil
	}
	var bytes []byte
	switch v := value.(type) {
	case []byte:
		bytes = v
	case string:
		bytes = []byte(v)
	default:
		return errors.New("unsupported type for MediaList")
	}
	if len(bytes) == 0 {
		*m = MediaList{}
		return nil
	}
	return json.Unmarshal(bytes, m)
}

type JSONMap map[string]any

func (j JSONMap) Value() (driver.Value, error) {
	if j == nil {
		return "{}", nil
	}
	b, err := json.Marshal(j)
	return string(b), err
}

func (j *JSONMap) Scan(value any) error {
	if value == nil {
		*j = JSONMap{}
		return nil
	}
	var bytes []byte
	switch v := value.(type) {
	case []byte:
		bytes = v
	case string:
		bytes = []byte(v)
	default:
		return errors.New("unsupported type for JSONMap")
	}
	if len(bytes) == 0 {
		*j = JSONMap{}
		return nil
	}
	return json.Unmarshal(bytes, j)
}

// --- Core Domain Models ---

type User struct {
	ID           uint       `gorm:"primaryKey" json:"id"`
	Email        string     `gorm:"size:191;uniqueIndex;not null" json:"email"`
	Nickname     string     `gorm:"size:64;not null" json:"nickname"`
	Avatar       string     `gorm:"size:255" json:"avatar"`
	Bio          string     `gorm:"size:255" json:"bio"`
	City         string     `gorm:"size:64" json:"city"`
	Badges       StringList `gorm:"type:text" json:"badges"`
	Role         string     `gorm:"size:32;default:user" json:"role"`
	PasswordHash string     `gorm:"size:255;not null" json:"-"`
	Pets         []Pet      `gorm:"foreignKey:UserID" json:"pets,omitempty"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
}

// UserIdentity decouples third-party/multi-end login providers (email, phone, wechat_miniapp, apple).
type UserIdentity struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	UserID      uint      `gorm:"index;not null" json:"user_id"`
	Provider    string    `gorm:"size:32;uniqueIndex:idx_provider_uid;not null" json:"provider"`
	ProviderUID string    `gorm:"size:191;uniqueIndex:idx_provider_uid;not null" json:"provider_uid"`
	CreatedAt   time.Time `json:"created_at"`
}

type Pet struct {
	ID              uint       `gorm:"primaryKey" json:"id"`
	UserID          uint       `gorm:"index;not null" json:"user_id"`
	Owner           *User      `gorm:"foreignKey:UserID" json:"owner,omitempty"`
	Name            string     `gorm:"size:64;not null" json:"name"`
	Species         string     `gorm:"size:32;index;not null" json:"species"` // cat | dog | exotic
	Breed           string     `gorm:"size:64" json:"breed"`
	Gender          string     `gorm:"size:16;default:unknown" json:"gender"` // male | female | unknown
	Birthday        string     `gorm:"size:16" json:"birthday"`               // YYYY-MM-DD
	AdoptedAt       string     `gorm:"size:16" json:"adopted_at"`
	WeightKg        float64    `json:"weight_kg"`
	Neutered        bool       `json:"neutered"`
	Avatar          string     `gorm:"size:255" json:"avatar"`
	PersonalityTags StringList `gorm:"type:text" json:"personality_tags"`
	Allergies       string     `gorm:"size:255" json:"allergies"`
	Bio             string     `gorm:"size:255" json:"bio"`
	FollowerCount   int        `gorm:"default:0" json:"follower_count"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
}

type PetHealthLog struct {
	ID         uint       `gorm:"primaryKey" json:"id"`
	PetID      uint       `gorm:"index;not null" json:"pet_id"`
	UserID     uint       `gorm:"index;not null" json:"user_id"`
	LogType    string     `gorm:"size:32;index;not null" json:"log_type"` // weight | vaccine | deworming | grooming
	Title      string     `gorm:"size:128;not null" json:"title"`
	ValueFloat *float64   `json:"value_float,omitempty"`
	RecordedAt time.Time  `gorm:"index" json:"recorded_at"`
	NextDueAt  *time.Time `json:"next_due_at,omitempty"`
	Notes      string     `gorm:"size:500" json:"notes"`
	CreatedAt  time.Time  `json:"created_at"`
}

// Post is polymorphic across daily, qa, and review so discovery feed & search stay unified.
type Post struct {
	ID            uint       `gorm:"primaryKey" json:"id"`
	UserID        uint       `gorm:"index;not null" json:"user_id"`
	Author        User       `gorm:"foreignKey:UserID" json:"author"`
	Type          string     `gorm:"size:24;index;not null;default:daily" json:"type"` // daily | qa | review
	Species       string     `gorm:"size:24;index;default:all" json:"species"`         // cat | dog | exotic | all
	Title         string     `gorm:"size:160;not null" json:"title"`
	Content       string     `gorm:"type:text;not null" json:"content"`
	Media         MediaList  `gorm:"type:text" json:"media"`
	Tags          StringList `gorm:"type:text" json:"tags"`
	City          string     `gorm:"size:64;index" json:"city"`
	ReviewMeta    JSONMap    `gorm:"type:text" json:"review_meta,omitempty"`
	QAMeta        JSONMap    `gorm:"type:text" json:"qa_meta,omitempty"`
	LikeCount     int        `gorm:"default:0" json:"like_count"`
	BookmarkCount int        `gorm:"default:0" json:"bookmark_count"`
	CommentCount  int        `gorm:"default:0" json:"comment_count"`
	LinkedPets    []Pet      `gorm:"many2many:post_pet_refs;" json:"linked_pets"`
	LikedByMe     bool       `gorm:"-" json:"liked_by_me"`
	BookmarkedBy  bool       `gorm:"-" json:"bookmarked_by_me"`
	CreatedAt     time.Time  `gorm:"index" json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at"`
}

type PostLike struct {
	ID        uint      `gorm:"primaryKey"`
	PostID    uint      `gorm:"uniqueIndex:idx_post_user_like;not null"`
	UserID    uint      `gorm:"uniqueIndex:idx_post_user_like;not null"`
	CreatedAt time.Time
}

type PostBookmark struct {
	ID        uint      `gorm:"primaryKey"`
	PostID    uint      `gorm:"uniqueIndex:idx_post_user_bookmark;not null"`
	UserID    uint      `gorm:"uniqueIndex:idx_post_user_bookmark;not null"`
	CreatedAt time.Time
}

type Comment struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	PostID     uint      `gorm:"index;not null" json:"post_id"`
	UserID     uint      `gorm:"index;not null" json:"user_id"`
	Author     User      `gorm:"foreignKey:UserID" json:"author"`
	ParentID   *uint     `gorm:"index" json:"parent_id,omitempty"`
	Content    string    `gorm:"type:text;not null" json:"content"`
	IsAccepted bool      `gorm:"default:false" json:"is_accepted"`
	CreatedAt  time.Time `json:"created_at"`
}

// MapPoi uses GCJ-02 coordinates for China Web / WeChat MiniApp consistency.
type MapPoi struct {
	ID          uint       `gorm:"primaryKey" json:"id"`
	CreatorID   uint       `gorm:"index" json:"creator_id"`
	Name        string     `gorm:"size:128;not null" json:"name"`
	Category    string     `gorm:"size:32;index;not null" json:"category"` // restaurant | park | hospital | grooming
	City        string     `gorm:"size:64;index;not null" json:"city"`
	Address     string     `gorm:"size:255;not null" json:"address"`
	Lat         float64    `gorm:"index" json:"lat"`
	Lng         float64    `gorm:"index" json:"lng"`
	PetRules    StringList `gorm:"type:text" json:"pet_rules"`
	OpenHours   string     `gorm:"size:64" json:"open_hours"`
	Rating      float64    `gorm:"default:4.8" json:"rating"`
	ReviewCount int        `gorm:"default:1" json:"review_count"`
	CoverURL    string     `gorm:"size:255" json:"cover_url"`
	Description string     `gorm:"size:500" json:"description"`
	CreatedAt   time.Time  `json:"created_at"`
}

type HelpOrder struct {
	ID          uint       `gorm:"primaryKey" json:"id"`
	UserID      uint       `gorm:"index;not null" json:"user_id"`
	Author      User       `gorm:"foreignKey:UserID" json:"author"`
	PetID       *uint      `gorm:"index" json:"pet_id,omitempty"`
	Pet         *Pet       `gorm:"foreignKey:PetID" json:"pet,omitempty"`
	OrderType   string     `gorm:"size:32;index;not null" json:"order_type"` // adoption | lost_pet | pet_sitting
	Status      string     `gorm:"size:32;index;default:open" json:"status"` // open | negotiating | confirmed | in_progress | completed | closed
	Title       string     `gorm:"size:160;not null" json:"title"`
	Description string     `gorm:"type:text;not null" json:"description"`
	City        string     `gorm:"size:64;index" json:"city"`
	District    string     `gorm:"size:64" json:"district"`
	Lat         float64    `json:"lat"`
	Lng         float64    `json:"lng"`
	ContactHint string     `gorm:"size:128" json:"contact_hint"`
	Extra       JSONMap    `gorm:"type:text" json:"extra"`
	Media       MediaList  `gorm:"type:text" json:"media"`
	CreatedAt   time.Time  `gorm:"index" json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
}

type HelpRecord struct {
	ID         uint       `gorm:"primaryKey" json:"id"`
	OrderID    uint       `gorm:"index;not null" json:"order_id"`
	UserID     uint       `gorm:"index;not null" json:"user_id"`
	Author     User       `gorm:"foreignKey:UserID" json:"author"`
	RecordType string     `gorm:"size:32;not null" json:"record_type"` // adoption_apply | lost_clue | sitting_checkin | review
	Content    string     `gorm:"type:text;not null" json:"content"`
	Checklist  StringList `gorm:"type:text" json:"checklist"`
	Media      MediaList  `gorm:"type:text" json:"media"`
	CreatedAt  time.Time  `json:"created_at"`
}
