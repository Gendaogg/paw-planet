# 毛孩子星球 · PawPlanet

温暖治愈系综合宠物社区平台（响应式 Web 全栈项目，架构原生兼容后续微信小程序 / App 接入）。

## 技术栈（方案 B）

- **前端 (`web/`)**：React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + React Router v7 + Lucide Icons
- **后端 (`server/`)**：Go (Gin + GORM) + JWT 双 Token（Access/Refresh）+ 统一 `/api/v1` 多端接口规范
- **基础设施 (`docker-compose.yml`)**：MySQL 8.0（映射端口 `3307`）+ Redis 7（映射端口 `6380`）

> 端口已避开本机常见冲突端口：`MySQL 3307`、`Redis 6380`、`Go API 8088`、`React Web 5178`。

## 已落地功能（M1 完整骨架 + 四大板块轻量闭环）

1. **多端统一鉴权与人挂多宠模型**
   - 双 Token 认证 + `user_identities` 多端登录绑定表（预留微信 OpenID/UnionID 与 Apple Sign In）。
   - 人为主体可挂载 `0..N` 只宠物（0 宠用户天然支持「云吸宠」模式）。
2. **发现广场 & 萌宠日常**
   - 混合发现流（综合 / 日常 / 问答 / 测评 + 猫狗异宠筛选 + 全局搜索 + 游标分页）。
   - 发帖支持 `@关联宠物`（自动沉淀至宠物成长时间轴）、本地图片上传与 AI 帮写文案。
3. **养宠问答 & 结构化好物测评**
   - 问答支持采纳最佳回答；测评自带四维评分（适口性 / 配料安全 / 性价比 / 便便状态）与优缺点避坑卡片。
4. **LBS 宠物友好地图（GCJ-02 规范）**
   - 餐厅、公园、24h 宠物医院、洗护寄养分类筛选与坐标可视化预览，支持用户共创上报新地点。
5. **公益与邻里互助中心**
   - 领养与送养（申请表留痕）、同城紧急寻宠（线索上报）、邻里互助上门喂养（状态流转 + 上门照护清单打卡），默认脱敏隐私保护。
6. **多宠数字档案 & 场景嵌入式 AI 顾问**
   - 电子宠物身份证（支持一键导出 PNG 海报）、体重变化趋势 SVG 折线图、疫苗/驱虫日历提醒、成长时间轴。
   - AI 养宠顾问自动读取所选宠物档案（品种/体重/绝育/过敏史），内置急症红线关键词检测并联动展示 24h 宠物医院；在 `server/.env` 配置任意 OpenAI 兼容密钥即可切换真实大模型。

## 快速启动

### 1. 启动 MySQL 8 与 Redis 7
```bash
docker compose up -d
```

### 2. 启动 Go 后端（默认监听 `:8088`，首次启动自动建表并写入演示种子数据）
```bash
cd server
go run ./cmd/server
```
- 健康检查：`http://localhost:8088/api/v1/health`
- 在线 Swagger UI：`http://localhost:8088/docs`
- OpenAPI 3.0.3 导出地址（支持自动化测试平台 URL 直接导入）：
  - JSON：`http://localhost:8088/openapi.json`（本地文件：`server/docs/openapi.json`）
  - YAML：`http://localhost:8088/openapi.yaml`（本地文件：`server/docs/openapi.yaml`）
- 演示账号：`demo@pawplanet.cn` / `paw123456`（登录弹窗内支持一键体验）

### 3. 启动 React 19 前端（默认监听 `:5178`）
```bash
cd web
npm install
npm run dev
```
访问 `http://localhost:5178` 即可开始体验。

## 后续迭代建议（M2 → M3）

- **实时社交互动**：在 `server/internal/ws` 引入 Gorilla WebSocket Hub，接通 1v1 私信、约遛活动自动建群、已读回执与实时通知红点。
- **真实地图底图**：在 `web/src/pages/MapPage.tsx` 接入高德地图 JS API Key（后端 `map_pois` 已按 GCJ-02 标准存储）。
- **多端扩展**：小程序 / React Native / Flutter 端直接复用 `/api/v1/*` 接口与双 JWT 鉴权，并扩展 `user_identities` 绑定微信登录。
