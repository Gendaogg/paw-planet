FROM golang:1.23-alpine AS builder

ARG GOPROXY=https://goproxy.cn,direct
ENV GOPROXY=${GOPROXY} \
    CGO_ENABLED=0 \
    GOOS=linux

WORKDIR /src

# Download dependencies first for better layer caching
COPY go.mod go.sum ./
RUN go mod download

COPY cmd ./cmd
COPY docs ./docs
COPY internal ./internal

RUN go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server

FROM alpine:3.20

RUN apk add --no-cache ca-certificates tzdata wget \
    && addgroup -S app \
    && adduser -S app -G app \
    && mkdir -p /app/uploads \
    && chown -R app:app /app

ENV TZ=Asia/Shanghai

WORKDIR /app
COPY --from=builder --chown=app:app /out/server /app/server

USER app
EXPOSE 8088

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=4 \
    CMD wget -qO- http://127.0.0.1:8088/api/v1/health | grep -q '"mysql":"ok"' || exit 1

ENTRYPOINT ["/app/server"]
