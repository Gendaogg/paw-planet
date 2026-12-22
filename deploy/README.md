# paw-planet 云服务器首次部署指南（2核2G + Docker Compose + 宿主机 Nginx HTTPS）

## 架构与端口规划

| 服务 | 容器名 | 内存上限 (`mem_limit`) | 端口映射 | 说明 |
| --- | --- | --- | --- | --- |
| `mysql` | `paw-planet-mysql` | `512m` | 仅内网 | MySQL 8.0（已关闭 `performance_schema` 并调低缓存适配 2C2G） |
| `redis` | `paw-planet-redis` | `96m` | 仅内网 | Redis 7 Alpine（`maxmemory 64mb`） |
| `api` | `paw-planet-api` | `128m` | 仅内网 `8088` | Go Gin 二进制，`paw_uploads` 卷持久化 `/app/uploads` |
| `web` | `paw-planet-web` | `64m` | `127.0.0.1:8089:80` | Nginx 托管 React SPA 并反代 `/api/`、`/uploads/`、`/openapi.*`、`/docs` |

- `mysql`、`redis`、`api` 不暴露任何宿主机端口，避免与同机的 `ai-api-test-platform` 冲突。
- 宿主机 `127.0.0.1:8089` 由宿主机 Nginx 通过公网子域名 + HTTPS 对外提供服务，供测试平台通过公网域名访问（绕开 Docker SSRF 对 `127.0.0.1` 的拦截）。

## 1. 可选：为 2核2G 服务器开启 2GB Swap（强烈建议）

防止并发执行 `docker compose up -d --build`（Go + Vite 构建）时触发 OOM：

```bash
free -h
# 若 Swap 为 0，执行以下命令创建 2GB Swap：
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 2. 拉取代码并准备生产 `.env`

```bash
sudo mkdir -p /opt/paw-planet
sudo chown "$USER:$USER" /opt/paw-planet
git clone https://github.com/Gendaogg/paw-planet.git /opt/paw-planet
cd /opt/paw-planet

cp .env.example .env
# 生成强随机密钥（仅包含字母数字，避免 MySQL DSN 转义问题）
echo "MYSQL_PASSWORD=$(openssl rand -hex 16)"
echo "MYSQL_ROOT_PASSWORD=$(openssl rand -hex 16)"
echo "JWT_SECRET=$(openssl rand -hex 32)"

# 编辑 .env，替换域名与上述密钥：
#   PAW_HOST_PORT=8089
#   CORS_ORIGINS=https://<PAW_DOMAIN>
#   PUBLIC_BASE_URL=https://<PAW_DOMAIN>
nano .env
```

> 注意：`MYSQL_PASSWORD` / `MYSQL_ROOT_PASSWORD` 仅在首次初始化 `paw_mysql_data` 空卷时生效。

## 3. 首次构建并启动容器

```bash
cd /opt/paw-planet
docker compose up -d --build
docker compose ps
docker stats --no-stream

# 验证本机回环健康检查（应返回 HTTP 200 且 mysql=ok）
curl -fsS http://127.0.0.1:8089/api/v1/health
echo
```

## 4. 配置宿主机 Nginx 反向代理与 HTTPS

1. 将公网子域名 `<PAW_DOMAIN>` 的 DNS `A` 记录解析到云服务器公网 IP，并放行安全组 `80` / `443` 端口。
2. 拷贝模板并替换 `<PAW_DOMAIN>`：

```bash
sudo cp /opt/paw-planet/deploy/nginx/paw-planet.conf.example /etc/nginx/sites-available/paw-planet.conf
sudo sed -i 's/<PAW_DOMAIN>/paw.yourdomain.com/g' /etc/nginx/sites-available/paw-planet.conf
sudo ln -sf /etc/nginx/sites-available/paw-planet.conf /etc/nginx/sites-enabled/paw-planet.conf
```

3. 若尚未申请证书，先注释 `443` server 块和 `301` 跳转后执行 `sudo nginx -t && sudo systemctl reload nginx`，再用 Certbot 签发：

```bash
sudo certbot --nginx -d paw.yourdomain.com
```

（若已使用其他方式签好证书，直接修改 `ssl_certificate` 与 `ssl_certificate_key` 路径，然后执行 `sudo nginx -t && sudo systemctl reload nginx`。）

4. 验证公网 HTTPS：

```bash
curl -fsS https://paw.yourdomain.com/api/v1/health
echo
```

## 5. 为 GitHub Actions 准备 SSH 部署密钥

在你的电脑或服务器上生成一对**专用** ed25519 部署密钥（不要设置 passphrase）：

```bash
ssh-keygen -t ed25519 -C "github-actions-paw-planet" -f ~/.ssh/paw_planet_deploy -N ""
# 将公钥追加到云服务器 DEPLOY_USER 的 authorized_keys
cat ~/.ssh/paw_planet_deploy.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
# 私钥全文填入 GitHub Secret: DEPLOY_SSH_KEY
cat ~/.ssh/paw_planet_deploy
```

若 `paw-planet` 是私有仓库，还需在云服务器上配置 Deploy Key / git 凭据，确保 `git fetch origin main` 免交互成功。

## 6. 在测试平台更新环境地址与导入最新 OpenAPI

1. 登录 `ai-api-test-platform`，将 `paw-planet` 对应环境的 Base URL 修改为 `https://<PAW_DOMAIN>`（**不要**使用 `http://127.0.0.1:8088` 或 `http://127.0.0.1:8089`）。
2. 如需同步最新接口契约，可从 `https://<PAW_DOMAIN>/openapi.json` 或 `https://<PAW_DOMAIN>/openapi.yaml` 导入。
3. 记录下 `TEST_PROJECT_ID`、`TEST_ENV_ID`、`WEBHOOK_TOKEN`（以及可选的 `TEST_SUITE_IDS`）并填入 GitHub Secrets。

## 本地开发叠加说明

在开发机上只需启动 MySQL 与 Redis（绑定本机 `127.0.0.1:3307` 与 `127.0.0.1:6380`）时执行：

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d mysql redis
```
