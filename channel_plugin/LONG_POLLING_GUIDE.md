# Demo Chat Channel - Long Polling 实现

## 📋 概述

本项目实现了基于 **Long Polling** 的 demo-chat channel plugin，用于 OpenClaw 与 Python backend 之间的消息通信。

## 🔄 架构说明

```
用户 → Web Frontend → Python Backend ← Long Polling ← demo-chat channel → OpenClaw Gateway → AI Agent
```

### Long Polling 工作流程

1. **demo-chat channel** 向 Python backend 发起 Long Polling 请求
2. **Python backend** 保持连接打开，等待新消息（最长 30 秒）
3. **用户** 通过 Web Frontend 发送消息
4. **Python backend** 立即返回消息给 demo-chat channel
5. **demo-chat channel** 将消息传递给 OpenClaw Gateway
6. **OpenClaw Gateway** 处理消息并生成回复
7. **demo-chat channel** 将回复发送回 Python backend
8. **Python backend** 通过 Long Polling 返回给 Web Frontend

## 🚀 快速开始

### 1. 启动 Python Backend

```bash
cd backend
source venv/bin/activate  # 如果使用虚拟环境
python app.py
```

Backend 将在 `http://localhost:8000` 启动。

### 2. 安装 demo-chat channel plugin

```bash
cd /Users/ybyao07/Documents/openclaw学习/new_channel/channel_plugin
npm install
npm run build
openclaw plugins install --link .
```

### 3. 配置 OpenClaw

编辑 `~/.openclaw/openclaw.json`，添加 demo-chat 配置：

```json
{
  "channels": {
    "demo-chat": {
      "token": "demo-token",
      "backendUrl": "http://localhost:8000",
      "enabled": true
    }
  }
}
```

### 4. 重启 OpenClaw Gateway

```bash
openclaw gateway restart
```

### 5. 启动 Web Frontend

```bash
cd webfront
# 使用任意 HTTP 服务器，例如：
python -m http.server 3000
# 或
npx serve .
```

访问 `http://localhost:3000`

## 🧪 测试 Long Polling

### 方法 1：使用测试脚本

```bash
chmod +x test-long-polling.sh
./test-long-polling.sh
```

### 方法 2：手动测试

#### 测试 Long Polling 端点

```bash
# 发送消息
curl -X POST http://localhost:8000/chat/send \
  -H "Content-Type: application/json" \
  -d '{"to": "user1", "text": "测试消息"}'

# Long Polling（应该立即返回）
curl "http://localhost:8000/poll/long?consumer=channel&timeout=30"

# Long Polling 超时测试（没有消息时）
curl "http://localhost:8000/poll/long?consumer=channel&timeout=5"
```

#### 测试完整流程

1. 打开 Web Frontend (`http://localhost:3000`)
2. 输入接收者（如 "user1"）
3. 输入消息（如 "你好，请介绍一下自己"）
4. 点击"发送"
5. 等待 OpenClaw 的回复

## 📊 API 端点

### Long Polling 端点

**GET /poll/long**

参数：
- `consumer`: 消费者类型 (`channel` 或 `frontend`)
- `last_message_id`: 上次收到的消息 ID（可选）
- `timeout`: 超时时间（秒，默认 30）

返回：
```json
{
  "messages": [
    {
      "id": "poll-msg-1-1234567890",
      "from": "user",
      "to": "user1",
      "text": "测试消息",
      "timestamp": 1234567890
    }
  ],
  "last_message_id": "poll-msg-1-1234567890",
  "timeout": false
}
```

### 其他端点

- `POST /chat/send`: 发送消息
- `GET /poll/messages`: 普通轮询
- `POST /poll/ack`: 确认消息
- `POST /poll/reply`: 发送回复
- `GET /poll/stats`: 查看队列统计

## 🔍 调试

### 查看 OpenClaw Gateway 日志

```bash
tail -f ~/.openclaw/logs/gateway.log | grep demo-chat
```

### 查看 Python Backend 日志

Backend 控制台会输出详细日志：
- `[Long Polling]` - Long Polling 相关日志
- `[Backend]` - 消息处理日志

### 查看 demo-chat channel 日志

OpenClaw Gateway 日志中会显示：
- `[demo-chat]` - 插件注册日志
- `[demo-chat-long-polling]` - Long Polling 服务日志

## ⚙️ 配置选项

### 环境变量

- `DEMO_CHAT_BACKEND_URL`: Python backend 地址（默认：`http://localhost:8000`）

### OpenClaw 配置

```json
{
  "channels": {
    "demo-chat": {
      "token": "your-token",
      "backendUrl": "http://your-backend-url:8000",
      "enabled": true,
      "dmPolicy": "open"
    }
  }
}
```

## 🆚 Long Polling vs HTTP Polling

| 特性 | Long Polling | HTTP Polling |
|------|-------------|--------------|
| 实时性 | ⭐⭐⭐⭐⭐ 接近实时 | ⭐⭐⭐ 有延迟 |
| 资源占用 | ⭐⭐⭐⭐ 较少请求 | ⭐⭐ 频繁请求 |
| 实现复杂度 | ⭐⭐⭐ 中等 | ⭐⭐⭐⭐⭐ 简单 |
| 服务器压力 | ⭐⭐⭐ 保持连接 | ⭐⭐ 频繁连接 |

## 🐛 常见问题

### 1. Long Polling 一直超时

**原因**：没有新消息

**解决**：发送测试消息后重试

### 2. demo-chat channel 未启动

**原因**：插件未正确安装或配置

**解决**：
```bash
openclaw plugins list
openclaw gateway restart
```

### 3. 消息未传递给 OpenClaw

**原因**：配置错误或 API 调用失败

**解决**：检查 Gateway 日志和 Backend 日志

## 📝 更新日志

### v2.0.0 (2026-04-05)

- ✅ 实现 Long Polling 支持
- ✅ 添加后台服务注册
- ✅ 优化消息流转机制
- ✅ 添加事件通知机制

## 📚 参考资料

- [OpenClaw 官方文档](https://docs.openclaw.ai)
- [OpenClaw Plugin SDK](https://docs.openclaw.ai/plugins/sdk-channel-plugins)
- [WebSocket Channel 开发实战](https://blog.csdn.net/weixin_41120248/article/details/158813677)
