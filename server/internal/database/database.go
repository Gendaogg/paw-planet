package database

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/redis/go-redis/v9"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"paw-planet/server/internal/config"
	"paw-planet/server/internal/model"
)

type Store struct {
	DB    *gorm.DB
	Redis *redis.Client
}

func Init(cfg *config.Config) (*Store, error) {
	var db *gorm.DB
	var err error

	gormCfg := &gorm.Config{
		Logger: logger.Default.LogMode(logger.Warn),
	}

	// Retry up to 15 times so startup right after docker-compose works smoothly.
	for i := 1; i <= 15; i++ {
		db, err = gorm.Open(mysql.Open(cfg.MySQLDSN), gormCfg)
		if err == nil {
			sqlDB, pingErr := db.DB()
			if pingErr == nil && sqlDB.Ping() == nil {
				sqlDB.SetMaxOpenConns(25)
				sqlDB.SetMaxIdleConns(10)
				sqlDB.SetConnMaxLifetime(30 * time.Minute)
				break
			}
			if pingErr != nil {
				err = pingErr
			}
		}
		log.Printf("[mysql] waiting for database (attempt %d/15): %v", i, err)
		time.Sleep(2 * time.Second)
	}
	if err != nil {
		return nil, fmt.Errorf("failed to connect mysql: %w", err)
	}

	if err := db.AutoMigrate(
		&model.User{},
		&model.UserIdentity{},
		&model.Pet{},
		&model.PetHealthLog{},
		&model.Post{},
		&model.PostLike{},
		&model.PostBookmark{},
		&model.Comment{},
		&model.MapPoi{},
		&model.HelpOrder{},
		&model.HelpRecord{},
	); err != nil {
		return nil, fmt.Errorf("failed to automigrate mysql: %w", err)
	}

	rdb := redis.NewClient(&redis.Options{
		Addr:     cfg.RedisAddr,
		Password: cfg.RedisPassword,
		DB:       0,
	})
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	if pingErr := rdb.Ping(ctx).Err(); pingErr != nil {
		log.Printf("[redis] warning: redis not reachable at %s (%v), continuing without cache", cfg.RedisAddr, pingErr)
	} else {
		log.Printf("[redis] connected at %s", cfg.RedisAddr)
	}

	return &Store{DB: db, Redis: rdb}, nil
}
