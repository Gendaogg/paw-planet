package database

import (
	"log"
	"time"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"paw-planet/server/internal/model"
)

func floatPtr(v float64) *float64 { return &v }
func timePtr(t time.Time) *time.Time { return &t }

// SeedIfEmpty inserts vivid Chinese demo data on first run so the portfolio site feels alive immediately.
func SeedIfEmpty(db *gorm.DB) {
	var count int64
	if err := db.Model(&model.User{}).Count(&count).Error; err != nil || count > 0 {
		return
	}

	log.Println("[seed] initializing demo data for 毛孩子星球...")
	pwHash, _ := bcrypt.GenerateFromPassword([]byte("paw123456"), bcrypt.DefaultCost)

	lin := model.User{
		Email:        "demo@pawplanet.cn",
		Nickname:     "林小橘和布丁",
		Avatar:       "/illustrations/avatar-lin.svg",
		Bio:          "两猫一柯基的科学养宠日记｜常驻上海徐汇",
		City:         "上海",
		Badges:       model.StringList{"养宠认证", "测评达人", "热心宠友"},
		Role:         "user",
		PasswordHash: string(pwHash),
	}
	chen := model.User{
		Email:        "chen@pawplanet.cn",
		Nickname:     "阿辰带薯条逛公园",
		Avatar:       "/illustrations/avatar-chen.svg",
		Bio:          "柯基训导爱好者｜每周六世纪公园约遛",
		City:         "上海",
		Badges:       model.StringList{"养宠认证", "约遛队长"},
		Role:         "user",
		PasswordHash: string(pwHash),
	}
	su := model.User{
		Email:        "su@pawplanet.cn",
		Nickname:     "苏苏云吸宠中",
		Avatar:       "/illustrations/avatar-su.svg",
		Bio:          "准养猫新手｜疯狂做功课 & 帮朋友上门喂猫",
		City:         "杭州",
		Badges:       model.StringList{"热心宠友"},
		Role:         "user",
		PasswordHash: string(pwHash),
	}

	db.Create(&lin)
	db.Create(&chen)
	db.Create(&su)

	db.Create(&[]model.UserIdentity{
		{UserID: lin.ID, Provider: "email", ProviderUID: lin.Email},
		{UserID: chen.ID, Provider: "email", ProviderUID: chen.Email},
		{UserID: su.ID, Provider: "email", ProviderUID: su.Email},
	})

	buding := model.Pet{
		UserID:          lin.ID,
		Name:            "布丁",
		Species:         "cat",
		Breed:           "英短金渐层",
		Gender:          "male",
		Birthday:        "2024-03-18",
		AdoptedAt:       "2024-06-01",
		WeightKg:        4.85,
		Neutered:        true,
		Avatar:          "/illustrations/pet-cat-gold.svg",
		PersonalityTags: model.StringList{"黏人精", "干饭王", "听罐头声瞬移"},
		Allergies:       "对鸡肉冻干轻度软便，优先选火鸡/兔肉",
		Bio:             "一只觉得自己其实是小狗的圆脸金渐层",
		FollowerCount:   128,
	}
	zhima := model.Pet{
		UserID:          lin.ID,
		Name:            "芝麻",
		Species:         "exotic",
		Breed:           "金丝熊仓鼠",
		Gender:          "female",
		Birthday:        "2025-07-10",
		AdoptedAt:       "2025-08-20",
		WeightKg:        0.14,
		Neutered:        false,
		Avatar:          "/illustrations/pet-hamster.svg",
		PersonalityTags: model.StringList{"跑轮马拉松", "颊囊仓库", "夜行侠"},
		Allergies:       "无已知过敏，注意垫料低粉尘",
		Bio:             "每晚十一点准时开启跑轮健身模式",
		FollowerCount:   64,
	}
	shutiao := model.Pet{
		UserID:          chen.ID,
		Name:            "薯条",
		Species:         "dog",
		Breed:           "威尔士柯基犬",
		Gender:          "male",
		Birthday:        "2023-11-05",
		AdoptedAt:       "2024-01-12",
		WeightKg:        12.4,
		Neutered:        true,
		Avatar:          "/illustrations/pet-corgi.svg",
		PersonalityTags: model.StringList{"社牛小短腿", "飞盘狂魔", "电动蜜桃臀"},
		Allergies:       "无",
		Bio:             "腿虽短，但跑得比公园里一半边牧都快",
		FollowerCount:   215,
	}
	db.Create(&buding)
	db.Create(&zhima)
	db.Create(&shutiao)

	now := time.Now()
	healthLogs := []model.PetHealthLog{
		{PetID: buding.ID, UserID: lin.ID, LogType: "weight", Title: "例行称重", ValueFloat: floatPtr(4.35), RecordedAt: now.AddDate(0, -4, 0), Notes: "换季胃口不错"},
		{PetID: buding.ID, UserID: lin.ID, LogType: "weight", Title: "例行称重", ValueFloat: floatPtr(4.55), RecordedAt: now.AddDate(0, -3, 0), Notes: "加了每天15分钟逗猫棒"},
		{PetID: buding.ID, UserID: lin.ID, LogType: "weight", Title: "例行称重", ValueFloat: floatPtr(4.70), RecordedAt: now.AddDate(0, -2, 0), Notes: "体型匀称"},
		{PetID: buding.ID, UserID: lin.ID, LogType: "weight", Title: "例行称重", ValueFloat: floatPtr(4.80), RecordedAt: now.AddDate(0, -1, 0), Notes: "体检医生说控制到5kg以内"},
		{PetID: buding.ID, UserID: lin.ID, LogType: "weight", Title: "最新称重", ValueFloat: floatPtr(4.85), RecordedAt: now.AddDate(0, 0, -3), Notes: "稳定维持中"},
		{PetID: buding.ID, UserID: lin.ID, LogType: "deworming", Title: "体外+体内驱虫（大宠爱）", RecordedAt: now.AddDate(0, 0, -24), NextDueAt: timePtr(now.AddDate(0, 0, 6)), Notes: "滴剂滴在颈后，无不良反应"},
		{PetID: buding.ID, UserID: lin.ID, LogType: "vaccine", Title: "年度妙三多 + 狂犬加强", RecordedAt: now.AddDate(-1, 0, 18), NextDueAt: timePtr(now.AddDate(0, 0, 18)), Notes: "预约徐汇瑞派宠医复查抗体"},
		{PetID: shutiao.ID, UserID: chen.ID, LogType: "weight", Title: "运动后称重", ValueFloat: floatPtr(12.4), RecordedAt: now.AddDate(0, 0, -5), Notes: "腰线清晰，继续保持每日遛弯"},
	}
	db.Create(&healthLogs)

	posts := []model.Post{
		{
			UserID:  lin.ID,
			Type:    "daily",
			Species: "cat",
			Title:   "冬日午后的阳光猫饼！布丁把阳台地毯霸占成专属日光浴场",
			Content: "下午两点半阳光刚照进客厅，布丁准时摊成一张金黄色的猫饼，怎么叫都不抬头，只有撕开猫条声音能让耳朵转 180 度。关联了布丁的成长时间轴，留作 2 岁冬天的纪念～",
			Media:   model.MediaList{{URL: "/illustrations/post-sun-cat.svg", Type: "image"}},
			Tags:    model.StringList{"晒宠日常", "金渐层", "冬日治愈"},
			City:    "上海",
			LikeCount: 46, BookmarkCount: 12, CommentCount: 2,
			LinkedPets: []model.Pet{buding},
		},
		{
			UserID:  lin.ID,
			Type:    "review",
			Species: "cat",
			Title:   "【实测 30 天】某品牌高肉兔肉无谷全价猫粮：玻璃胃布丁终于不软便了",
			Content: "布丁之前吃鸡肉配方总是偶尔软便，这次按 7 天换粮法切到这款单肉源兔肉配方。颗粒不油腻、便便成型且气味明显减轻，配料表前三位都是鲜肉和肉粉，无豆类无诱食剂。唯一缺点是单价略高，活动囤货性价比更香。",
			Media:   model.MediaList{{URL: "/illustrations/post-food-review.svg", Type: "image"}},
			Tags:    model.StringList{"猫粮测评", "玻璃胃友好", "成分党"},
			City:    "上海",
			ReviewMeta: model.JSONMap{
				"product_name": "纯萃单肉源兔肉无谷猫粮",
				"brand":        "PawLab 实验室示例",
				"category":     "主粮",
				"scores": map[string]float64{
					"palatability": 4.8,
					"ingredients":  4.9,
					"value":        4.2,
					"stool":        4.9,
				},
				"pros":         "单肉源低敏、颗粒干爽不黑下巴、便便状态极佳",
				"cons":         "日常原价偏高，建议大促入手",
				"suitable_for": "玻璃胃/对鸡肉敏感的成猫",
			},
			LikeCount: 83, BookmarkCount: 54, CommentCount: 1,
			LinkedPets: []model.Pet{buding},
		},
		{
			UserID:  chen.ID,
			Type:    "daily",
			Species: "dog",
			Title:   "周末世纪公园草坪撒欢！薯条和三只柯基组成了短腿巡逻队",
			Content: "周六上午十点的草坪阳光刚刚好，薯条一进去就找到了三位同款小短腿，四个屁股排成一排追飞盘把路人都逗笑了！下周六同一时间继续约遛，欢迎社牛和慢热小狗一起来～",
			Media:   model.MediaList{{URL: "/illustrations/post-corgi-park.svg", Type: "image"}},
			Tags:    model.StringList{"同城约遛", "柯基日常", "宠物友好公园"},
			City:    "上海",
			LikeCount: 62, BookmarkCount: 19, CommentCount: 1,
			LinkedPets: []model.Pet{shutiao},
		},
		{
			UserID:  su.ID,
			Type:    "qa",
			Species: "cat",
			Title:   "准备接一只 4 个月大的小猫回家，第一周需要提前准备哪些必备清单？",
			Content: "下周要正式接主子回家啦！家里阳台已经约了全封窗，目前纠结猫砂盆选开放式还是顶入式、以及接回家第一天要不要直接洗澡？想听听各位资深家长的真实避坑建议。",
			Media:   model.MediaList{{URL: "/illustrations/post-qa-kitten.svg", Type: "image"}},
			Tags:    model.StringList{"新手养猫", "接猫清单", "避坑指南"},
			City:    "杭州",
			QAMeta: model.JSONMap{
				"category": "新手筹备",
				"solved":   true,
			},
			LikeCount: 39, BookmarkCount: 41, CommentCount: 1,
		},
		{
			UserID:  lin.ID,
			Type:    "daily",
			Species: "exotic",
			Title:   "给芝麻布置了森林风丰容造景！金丝熊躲进软木树洞里囤粮太可爱了",
			Content: "周末把 80cm 笼子的厚铺换成了低粉尘白杨木屑 + 纸棉混合，新放了一个陶瓷躲避屋和苹果枝，芝麻立刻开始疯狂搬运亚麻籽和蔬菜干，异宠党也要把仪式感拉满！",
			Media:   model.MediaList{{URL: "/illustrations/post-hamster-home.svg", Type: "image"}},
			Tags:    model.StringList{"异宠丰容", "金丝熊", "造景分享"},
			City:    "上海",
			LikeCount: 51, BookmarkCount: 28, CommentCount: 0,
			LinkedPets: []model.Pet{zhima},
		},
	}

	for i := range posts {
		db.Create(&posts[i])
	}

	comments := []model.Comment{
		{PostID: posts[0].ID, UserID: chen.ID, Content: "这张太阳烤猫饼的成色太标准了哈哈哈，布丁毛色好亮！"},
		{PostID: posts[0].ID, UserID: su.ID, Content: "云吸一口布丁！请问阳台地毯好打理猫毛吗？"},
		{PostID: posts[1].ID, UserID: su.ID, Content: "太及时了！收藏起来等接小猫后当换粮参考，成分分析很清晰。"},
		{PostID: posts[2].ID, UserID: lin.ID, Content: "短腿巡逻队哈哈哈哈，下次我用航空箱带布丁去公园咖啡馆围观你们！"},
		{PostID: posts[3].ID, UserID: lin.ID, Content: "核心避坑 3 点：1）接回家至少 1~2 周内千万别洗澡，容易应激；2）幼猫优先大号开放式猫砂盆，好进出且方便观察便便；3）先准备熟悉味道的旧毯子和过渡粮，前两天让它躲在安全角落慢慢熟悉。", IsAccepted: true},
	}
	db.Create(&comments)

	pois := []model.MapPoi{
		{
			CreatorID:   chen.ID,
			Name:        "徐汇滨江萌宠草坪乐园",
			Category:    "park",
			City:        "上海",
			Address:     "上海市徐汇区龙腾大道西岸绿地段",
			Lat:         31.1795,
			Lng:         121.4638,
			PetRules:    model.StringList{"大型犬可进", "设有围栏撒欢区", "免费宠物饮水点", "需自备拾便袋"},
			OpenHours:   "06:00 - 22:00",
			Rating:      4.9,
			ReviewCount: 38,
			CoverURL:    "/illustrations/post-corgi-park.svg",
			Description: "周末人气最高的江边草坪，有专门的中小型犬/大型犬分区，旁边就是多家宠物友好咖啡馆。",
		},
		{
			CreatorID:   lin.ID,
			Name:        "爪印咖啡 Paw & Latte（安福路店）",
			Category:    "restaurant",
			City:        "上海",
			Address:     "上海市徐汇区安福路 168 号",
			Lat:         31.2148,
			Lng:         121.4416,
			PetRules:    model.StringList{"室内外均可带宠", "免费提供爪爪奶泡", "提供牵引挂钩"},
			OpenHours:   "09:00 - 20:30",
			Rating:      4.8,
			ReviewCount: 24,
			CoverURL:    "/illustrations/post-sun-cat.svg",
			Description: "对猫咪推车和牵绳狗狗都非常友好，店员温柔，周末下午经常能遇到萌宠聚会。",
		},
		{
			CreatorID:   lin.ID,
			Name:        "安佑 24 小时宠物中心医院（徐汇总院）",
			Category:    "hospital",
			City:        "上海",
			Address:     "上海市徐汇区斜土路 2100 号",
			Lat:         31.1962,
			Lng:         121.4465,
			PetRules:    model.StringList{"24h 急诊", "猫狗独立诊室", "支持异宠基础诊疗"},
			OpenHours:   "24 小时营业",
			Rating:      4.9,
			ReviewCount: 61,
			CoverURL:    "/illustrations/post-qa-kitten.svg",
			Description: "配备猫科独立候诊区减少应激，急诊响应快，支持血常规、B超与夜间急症救治。",
		},
		{
			CreatorID:   su.ID,
			Name:        "西湖漫步宠物友好茶室",
			Category:    "restaurant",
			City:        "杭州",
			Address:     "杭州市西湖区满觉陇路 52 号",
			Lat:         30.2241,
			Lng:         120.1325,
			PetRules:    model.StringList{"庭院可落地", "提供宠物凉席与水碗", "需牵绳"},
			OpenHours:   "10:00 - 21:00",
			Rating:      4.7,
			ReviewCount: 15,
			CoverURL:    "/illustrations/post-hamster-home.svg",
			Description: "藏在桂花树下的安静小院，带毛孩子喝茶晒太阳非常惬意。",
		},
	}
	db.Create(&pois)

	orders := []model.HelpOrder{
		{
			UserID:      lin.ID,
			OrderType:   "adoption",
			Status:      "open",
			Title:       "【上海领养】3个月亲人小橘白「奶糖」，已内驱+第一针疫苗求温暖家庭",
			Description: "小区花园救助的小奶猫，体检非常健康，亲人爱呼噜，已学会用猫砂。希望领养人科学喂养、全屋封窗、接受前半年每月一次站内照片回访。",
			City:        "上海",
			District:    "徐汇区",
			Lat:         31.1885,
			Lng:         121.4370,
			ContactHint: "隐私保护：提交领养申请表后通过站内私信联系",
			Extra: model.JSONMap{
				"species":      "cat",
				"age":          "3 个月",
				"vaccinated":   true,
				"dewormed":     true,
				"neutered":     false,
				"requirements": []string{"全屋封窗", "科学喂养", "定期站内回访", "同住人同意"},
			},
			Media: model.MediaList{{URL: "/illustrations/post-qa-kitten.svg", Type: "image"}},
		},
		{
			UserID:      chen.ID,
			PetID:       &shutiao.ID,
			OrderType:   "pet_sitting",
			Status:      "open",
			Title:       "【元旦互助上门】徐汇田林附近求靠谱宠友 1 月 1 日~3 日帮忙上门喂猫铲屎",
			Description: "假期回老家 3 天，家里两只猫性格温顺不咬人，只需要每天上门一次添粮换水、清理猫砂盆并陪玩 15 分钟，每次上门在平台提交拍照打卡即可。可互换春节上门照护或感谢礼！",
			City:        "上海",
			District:    "徐汇区",
			Lat:         31.1742,
			Lng:         121.4250,
			ContactHint: "确认接单前隐藏具体楼栋门牌，全程走站内私信",
			Extra: model.JSONMap{
				"date_range": "2027-01-01 至 2027-01-03",
				"frequency":  "每天 1 次",
				"checklist":  []string{"换新鲜饮用水", "按量添猫粮", "清理猫砂盆", "观察精神状态并拍照打卡"},
				"exchange":   "支持同城互助互换 / 诚意感谢",
			},
			Media: model.MediaList{{URL: "/illustrations/post-sun-cat.svg", Type: "image"}},
		},
		{
			UserID:      su.ID,
			OrderType:   "lost_pet",
			Status:      "open",
			Title:       "【紧急寻宠】杭州西湖区文三路附近走失一只戴蓝色项圈的银渐层「团子」",
			Description: "昨晚 20:30 开门取快递时受惊跑出楼道，尾巴尖有一点灰黑色，右耳有轻微缺口，性格胆小不要强行追赶。如看到请立即在下方上报目击定位或站内私信，重谢！",
			City:        "杭州",
			District:    "西湖区",
			Lat:         30.2782,
			Lng:         120.1310,
			ContactHint: "发现线索请点击下方「上报目击线索」实时通知失主",
			Extra: model.JSONMap{
				"lost_time": "昨晚 20:30",
				"features":  "蓝色反光项圈、尾巴尖深灰、性格胆小",
				"reward":    "核实找回酬谢 ¥1000",
			},
			Media: model.MediaList{{URL: "/illustrations/pet-cat-gold.svg", Type: "image"}},
		},
	}
	db.Create(&orders)

	log.Println("[seed] demo data initialized successfully (demo account: demo@pawplanet.cn / paw123456)")
}
