package handler

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"paw-planet/server/internal/model"
	"paw-planet/server/internal/pkg/response"
)

type aiAdvisorReq struct {
	PetID    *uint  `json:"pet_id"`
	Mode     string `json:"mode"` // advisor | ingredients | caption
	Question string `json:"question" binding:"required,min=2,max=2000"`
}

var emergencyKeywords = []string{
	"百合", "葡萄", "巧克力", "木糖醇", "洋葱", "老鼠药",
	"抽搐", "尿闭", "呼吸困难", "口吐白沫", "便血", "持续呕吐", "误食",
}

func (h *Handler) AIAdvisor(c *gin.Context) {
	var req aiAdvisorReq
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "请输入你想咨询的问题或配料表内容")
		return
	}

	mode := req.Mode
	if mode == "" {
		mode = "advisor"
	}

	var pet *model.Pet
	petContext := "未绑定具体宠物档案（通用养宠建议模式）"
	if req.PetID != nil && *req.PetID > 0 {
		var p model.Pet
		if err := h.Store.DB.First(&p, *req.PetID).Error; err == nil {
			pet = &p
			neuteredStr := "未绝育"
			if p.Neutered {
				neuteredStr = "已绝育"
			}
			petContext = fmt.Sprintf("宠物：%s（%s / %s），体重 %.2fkg，%s，生日 %s，过敏/注意事项：%s",
				p.Name, p.Species, p.Breed, p.WeightKg, neuteredStr, p.Birthday, p.Allergies)
		}
	}

	// Emergency red-flag check
	emergency := false
	matchedAlerts := []string{}
	for _, kw := range emergencyKeywords {
		if strings.Contains(req.Question, kw) {
			emergency = true
			matchedAlerts = append(matchedAlerts, kw)
		}
	}

	var nearbyHospitals []model.MapPoi
	if emergency {
		h.Store.DB.Where("category = ?", "hospital").Limit(3).Find(&nearbyHospitals)
	}

	// If OpenAI-compatible API key is configured, call real model; otherwise provide context-aware structured reply.
	answer := ""
	providerMode := "demo_context_engine"
	if h.Cfg.AIAPIKey != "" && h.Cfg.AIAPIBase != "" {
		if liveReply, err := h.callLLM(mode, petContext, req.Question); err == nil && liveReply != "" {
			answer = liveReply
			providerMode = "live_llm"
		}
	}

	if answer == "" {
		answer = buildContextAwareReply(mode, pet, req.Question, emergency, matchedAlerts)
	}

	response.OK(c, gin.H{
		"mode":             mode,
		"provider_mode":    providerMode,
		"injected_context": petContext,
		"emergency_alert":  emergency,
		"matched_keywords": matchedAlerts,
		"hospitals":        nearbyHospitals,
		"answer":           answer,
		"disclaimer":       "AI 养宠顾问仅提供日常科普与照护参考，不可替代执业兽医临床诊断。",
	})
}

func (h *Handler) callLLM(mode, petContext, question string) (string, error) {
	sysPrompt := "你是「毛孩子星球」的温暖科学养宠助手。结合提供的宠物档案给出结构化、实用、易读的中文建议；涉及健康问题必须强调及时线下就医。"
	if mode == "ingredients" {
		sysPrompt = "你是宠物营养配料表分析专家。请按「肉源评估 / 谷物与淀粉 / 争议添加剂 / 适配体质建议」四个维度清晰拆解用户提供的宠粮成分表。"
	} else if mode == "caption" {
		sysPrompt = "你是宠物社区爆款文案助手。请结合宠物档案生成 3 条不同风格（主子第一人称 / 温暖治愈 / 简洁种草）的发帖文案及 4 个推荐话题标签。"
	}

	body, _ := json.Marshal(map[string]any{
		"model": h.Cfg.AIModel,
		"messages": []map[string]string{
			{"role": "system", "content": sysPrompt + "\n当前上下文：" + petContext},
			{"role": "user", "content": question},
		},
		"temperature": 0.7,
	})

	endpoint := strings.TrimRight(h.Cfg.AIAPIBase, "/") + "/chat/completions"
	httpReq, err := http.NewRequest(http.MethodPost, endpoint, bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Authorization", "Bearer "+h.Cfg.AIAPIKey)

	client := &http.Client{Timeout: 20 * time.Second}
	resp, err := client.Do(httpReq)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(resp.Body)

	var parsed struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.Unmarshal(raw, &parsed); err != nil || len(parsed.Choices) == 0 {
		return "", fmt.Errorf("empty llm response")
	}
	return parsed.Choices[0].Message.Content, nil
}

func buildContextAwareReply(mode string, pet *model.Pet, question string, emergency bool, alerts []string) string {
	petName := "毛孩子"
	petLine := ""
	if pet != nil {
		petName = pet.Name
		petLine = fmt.Sprintf("已自动读取 **%s**（%s，当前体重 %.2fkg）的档案", pet.Name, pet.Breed, pet.WeightKg)
		if pet.Allergies != "" {
			petLine += fmt.Sprintf("，并特别留意到它的过敏/注意事项：「%s」", pet.Allergies)
		}
		petLine += "。\n\n"
	}

	if emergency {
		return fmt.Sprintf(
			"⚠️ **高危急症预警**：检测到关键词【%s】！\n\n%s建议立即采取以下紧急步骤：\n1. **立刻联系附近 24 小时宠物医院**（已为你列出下方急诊医院入口），切勿在家盲目自行催吐或喂食人用药物。\n2. 记录发生时间、大概摄入量或症状持续时长，并拍下呕吐物/异物照片供医生快速判断。\n3. 保持 %s 安静保暖，尽快送医检查。",
			strings.Join(alerts, "、"), petLine, petName,
		)
	}

	switch mode {
	case "ingredients":
		return fmt.Sprintf(
			"%s**宠粮成分速览分析（演示引擎）**\n- **核心蛋白评估**：优先关注配料表前 3 位是否为明确单一动物肉源（如鲜兔肉、去骨鸡肉），避免模糊的“禽肉副产品”。\n- **碳水与致敏排查**：已结合你的输入检索常见致敏谷物与豆类；若 %s 肠胃偏敏感，建议执行 **7 天梯度换粮法**。\n- **喂食观察点**：换粮后连续 5 天在「宠物健康日志」记录软便情况与体重波动，方便复盘对比。\n\n> 提示：在 `server/.env` 中配置 `AI_API_BASE` 和 `AI_API_KEY` 即可无缝切换至真实多模态大模型分析。",
			petLine, petName,
		)
	case "caption":
		return fmt.Sprintf(
			"%s为你生成 3 条适配「毛孩子星球」的发帖文案：\n1. **主子口吻**：「今日份阳光刚刚好，本喵 %s 决定批准两脚兽多拍三张写真。」\n2. **温暖治愈**：「关于 %s 的日常碎片又多了一帧，每一次回头蹭蹭都在提醒我被需要有多幸福。」\n3. **简洁种草**：「记录 %s 的成长小事——%s」\n\n推荐标签：`#毛孩子日常` `#成长时间轴` `#科学养宠` `#萌宠治愈`",
			petLine, petName, petName, petName, question,
		)
	default:
		return fmt.Sprintf(
			"%s针对你的问题「%s」，给出以下科学养宠参考：\n1. **日常观察**：先确认 %s 近期进食量、饮水量、精神活跃度及排便形态是否平稳。\n2. **分步建议**：饮食调整遵循少量渐进原则，环境变化时保留熟悉气味的旧垫子以减少应激。\n3. **数据沉淀**：建议顺手把本次观察记入「多宠档案 → 健康日志」，如果 24~48 小时未见好转请尽快预约线下宠物医院检查。\n\n> 当前运行在内置档案感知演示引擎；在 `server/.env` 配置任意 OpenAI 兼容密钥即可启用实时大模型对话。",
			petLine, question, petName,
		)
	}
}

func (h *Handler) UploadFile(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		response.BadRequest(c, "请选择需要上传的文件（字段名 file）")
		return
	}
	if file.Size > 10*1024*1024 {
		response.BadRequest(c, "单个文件大小不能超过 10MB")
		return
	}

	ext := strings.ToLower(filepath.Ext(file.Filename))
	allowed := map[string]bool{".jpg": true, ".jpeg": true, ".png": true, ".webp": true, ".gif": true}
	if !allowed[ext] {
		response.BadRequest(c, "仅支持 jpg/jpeg/png/webp/gif 图片格式")
		return
	}

	if err := os.MkdirAll(h.Cfg.UploadDir, 0o755); err != nil {
		response.InternalError(c, "创建上传目录失败")
		return
	}

	filename := uuid.NewString() + ext
	dst := filepath.Join(h.Cfg.UploadDir, filename)
	if err := c.SaveUploadedFile(file, dst); err != nil {
		response.InternalError(c, "保存文件失败")
		return
	}

	publicURL := strings.TrimRight(h.Cfg.PublicBaseURL, "/") + "/uploads/" + filename
	response.Created(c, gin.H{
		"key": "/uploads/" + filename,
		"url": publicURL,
	})
}
