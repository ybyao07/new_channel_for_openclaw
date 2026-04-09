# Demo Chat Channel Plugin

一个用于 OpenClaw 的演示聊天渠道插件，展示了如何实现 Long Polling 消息通信机制。

## 📖 目录

- [项目介绍](#项目介绍)
- [功能特性](#功能特性)
- [架构说明](#架构说明)
- [安装配置](#安装配置)
- [使用方法](#使用方法)
- [开发指南](#开发指南)
- [API 文档](#api-文档)
- [测试](#测试)
- [故障排查](#故障排查)
- [许可证](#许可证)

## 🎯 项目介绍

Demo Chat Channel Plugin 是一个 OpenClaw 渠道插件，用于演示如何：

- 实现 Long Polling 消息通信机制
- 集成独立的 Python 后端服务
- 实现用户访问控制（allowlist）
- 支持 Markdown 格式的消息渲染
- 处理实时消息推送

该插件可以作为开发其他 OpenClaw 渠道插件的参考模板。

## ✨ 功能特性

### 核心功能

- ✅ **Long Polling 支持**：使用 Long Polling 机制实现实时消息通信
- ✅ **用户访问控制**：支持 allowlist、open、paired 三种安全策略
- ✅ **Markdown 渲染**：支持 Markdown 格式的消息显示
- ✅ **代码高亮**：支持多种编程语言的代码高亮
- ✅ **多用户支持**：支持多用户同时使用
- ✅ **消息队列**：基于用户 ID 的消息队列管理

### 技术特性

- 📦 **TypeScript 实现**：完整的类型支持
- 🔄 **异步通信**：基于 async/await 的异步处理
- 🛡️ **安全验证**：用户 ID 验证和访问控制
- 📊 **状态监控**：插件状态和健康检查
- 🔧 **易于扩展**：模块化设计，易于定制

## 🏗️ 架构说明

### 目录结构

```
channel_plugin/
├── src/
│   ├── access-control.ts       # 访问控制逻辑
│   ├── channel.ts              # 渠道插件主文件
│   ├── client.ts               # HTTP 客户端
│   ├── long-polling-service.ts # Long Polling 服务
│   ├── runtime.ts              # 运行时管理
│   └── shared.ts               # 共享配置和类型
├── index.ts                    # 运行时入口
├── setup-entry.ts              # 设置向导入口
├── openclaw.plugin.json        # 插件清单
├── package.json                # 项目配置
└── tsconfig.json               # TypeScript 配置
```

### 核心组件

#### 1. **Channel Plugin (channel.ts)**

主插件文件，定义了：
- 渠道配置（config）
- 安全策略（security）
- 消息发送（outbound）
- 配对流程（pairing）

#### 2. **Long Polling Service (long-polling-service.ts)**

Long Polling 服务，负责：
- 与 Python 后端通信
- 消息轮询和处理
- 消息确认机制

#### 3. **Access Control (access-control.ts)**

访问控制模块，实现：
- 用户 ID 标准化
- allowlist 验证
- 访问拒绝处理

#### 4. **Client (client.ts)**

HTTP 客户端，提供：
- 消息发送 API
- 文件上传 API
- Long Polling 请求

### 消息流程

```
用户消息 → Python Backend → OpenClaw Plugin → AI 处理 → 回复消息 → Python Backend → 用户
```

详细流程：

1. 用户通过 Web 前端发送消息
2. 消息存储到 Python Backend 的消息队列
3. OpenClaw Plugin 通过 Long Polling 获取消息
4. OpenClaw 处理消息并生成回复
5. 回复消息发送到 Python Backend
6. Web 前端通过 Long Polling 获取回复

## 📦 安装配置

### 前置要求

- Node.js 22+
- OpenClaw 2026.3.24+
- Python 3.14+（用于后端服务）

### 安装步骤

#### 1. 编译插件

```bash
cd /Users/ybyao07/Documents/openclaw学习/new_channel/channel_plugin
npm install
npm run build
```

#### 2. 配置 OpenClaw

在 `~/.openclaw/openclaw.json` 中添加配置：

```json
{
  "channels": {
    "demo-chat": {
      "enabled": true,
      "allowFrom": ["user1", "user2", "alice"],
      "dmSecurity": "allowlist"
    }
  }
}
```

#### 3. 启动 Python 后端

```bash
cd /Users/ybyao07/Documents/openclaw学习/new_channel/backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

#### 4. 重启 OpenClaw

```bash
openclaw gateway restart
```

### 配置说明

#### openclaw.plugin.json

```json
{
  "id": "demo-chat",
  "channels": ["demo-chat"],
  "configSchema": {
    "type": "object",
    "properties": {
      "allowFrom": {
        "type": "array",
        "items": { "type": "string" },
        "description": "允许的用户 ID 列表"
      },
      "dmSecurity": {
        "type": "string",
        "enum": ["allowlist", "open", "paired"],
        "default": "allowlist",
        "description": "私聊安全策略"
      }
    },
    "required": []
  }
}
```

#### 安全策略

| 策略 | 说明 |
|------|------|
| `allowlist` | 只有白名单中的用户可以使用 |
| `open` | 所有用户都可以使用 |
| `paired` | 需要配对验证 |

## 🚀 使用方法

### 基本使用

#### 1. 检查插件状态

```bash
openclaw channels list
```

预期输出：
```
✓ Demo Chat default: configured, enabled
```

#### 2. 发送消息

通过 Web 前端或 API 发送消息：

```bash
curl -X POST http://localhost:8000/chat/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "openclaw-agent",
    "from_id": "user1",
    "text": "你好"
  }'
```

#### 3. 接收回复

通过 Long Polling 获取回复：

```bash
curl "http://localhost:8000/poll/long?consumer=frontend&user_id=user1&timeout=30"
```

### Web 前端

打开 `webfront/index.html`：

1. 输入用户 ID（必须在 allowFrom 列表中）
2. 输入消息并发送
3. 查看 Markdown 格式的回复

### API 端点

#### Python Backend API

| 端点 | 方法 | 说明 |
|------|------|------|
| `/chat/send` | POST | 发送消息 |
| `/poll/long` | GET | Long Polling 获取消息 |
| `/poll/ack` | POST | 确认消息已处理 |
| `/poll/reply` | POST | 发送回复消息 |
| `/health` | GET | 健康检查 |

## 🔧 开发指南

### 开发环境设置

```bash
# 安装依赖
npm install

# 监听模式编译
npm run dev

# 单次编译
npm run build
```

### 添加新功能

#### 1. 添加新的安全策略

修改 `src/access-control.ts`：

```typescript
export function isSenderAllowed(params: {
  allow: string[];
  senderId: string;
  policy?: string;
}): boolean {
  const { allow, senderId, policy = "allowlist" } = params;
  
  switch (policy) {
    case "allowlist":
      return allow.includes(senderId);
    case "open":
      return true;
    case "paired":
      // 实现配对逻辑
      return checkPairing(senderId);
    default:
      return false;
  }
}
```

#### 2. 添加新的消息类型

修改 `src/channel.ts`：

```typescript
outbound: {
  deliveryMode: "direct",
  sendText: async (params: any) => { /* ... */ },
  sendMedia: async (params: any) => { /* ... */ },
  // 添加新的发送方法
  sendPoll: async (params: any) => {
    // 实现投票发送
  },
}
```

### 调试技巧

#### 1. 查看日志

```bash
# 实时查看日志
tail -f /tmp/openclaw/openclaw-*.log | grep demo-chat

# 查看最近日志
tail -n 100 /tmp/openclaw/openclaw-*.log | grep demo-chat
```

#### 2. 测试 Long Polling

```bash
# 测试 Long Polling 连接
curl -v "http://localhost:8000/poll/long?consumer=channel&timeout=5"
```

#### 3. 测试安全策略

```bash
# 测试未授权用户
curl -X POST http://localhost:8000/chat/send \
  -H "Content-Type: application/json" \
  -d '{"to": "openclaw-agent", "from_id": "hacker", "text": "test"}'
```

## 📚 API 文档

### TypeScript API

#### ResolvedDemoChatAccount

```typescript
type ResolvedDemoChatAccount = {
  accountId: string | null;
  token?: string;
  allowFrom: string[];
  dmPolicy: string | undefined;
};
```

#### DemoChatClient

```typescript
class DemoChatClient {
  constructor(token: string);
  
  // 发送消息
  async sendMessage(to: string, text: string): Promise<MessageResult>;
  
  // 发送文件
  async sendFile(to: string, filePath: string): Promise<MessageResult>;
  
  // 发送私信
  async sendDm(to: string, text: string): Promise<MessageResult>;
  
  // 启动 Long Polling
  startPolling(interval: number): void;
  
  // 停止 Long Polling
  stopPolling(): void;
  
  // 设置消息回调
  setMessageCallback(callback: (message: any) => Promise<void>): void;
}
```

#### Long Polling Service

```typescript
// 启动 Long Polling
function startLongPolling(api: OpenClawPluginApi): void;

// 停止 Long Polling
function stopLongPolling(): void;
```

#### Access Control

```typescript
// 标准化 allowFrom 列表
function normalizeAllowFrom(allowFrom: Array<string | number>): string[];

// 检查发送者是否被允许
function isSenderAllowed(params: {
  allow: string[];
  senderId: string;
}): boolean;
```

### Python Backend API

#### POST /chat/send

发送消息到队列。

**请求体**：
```json
{
  "to": "openclaw-agent",
  "from_id": "user1",
  "text": "你好"
}
```

**响应**：
```json
{
  "success": true,
  "message_id": "poll-msg-123",
  "response": {
    "status": "queued",
    "message_id": "poll-msg-123"
  }
}
```

#### GET /poll/long

Long Polling 获取消息。

**参数**：
- `consumer`: 消费者类型（`channel` 或 `frontend`）
- `user_id`: 用户 ID（frontend 模式必需）
- `timeout`: 超时时间（秒）
- `last_message_id`: 上次消息 ID

**响应**：
```json
{
  "messages": [
    {
      "id": "poll-msg-456",
      "from": "openclaw",
      "to": "user1",
      "text": "你好！有什么可以帮助你的吗？",
      "timestamp": 1234567890
    }
  ],
  "last_message_id": "poll-msg-456",
  "timeout": false
}
```

## 🧪 测试

### 运行测试脚本

```bash
# 测试 Long Polling
./test-long-polling.sh

# 测试安全策略
./test-security.sh

# 测试用户 ID 功能
./test-user-id-fix.sh
```

### 手动测试

#### 1. 测试消息发送

```bash
# 发送消息
curl -X POST http://localhost:8000/chat/send \
  -H "Content-Type: application/json" \
  -d '{"to": "openclaw-agent", "from_id": "user1", "text": "测试消息"}'

# 获取回复
curl "http://localhost:8000/poll/long?consumer=frontend&user_id=user1&timeout=10"
```

#### 2. 测试访问控制

```bash
# 测试未授权用户（应该收到访问受限消息）
curl -X POST http://localhost:8000/chat/send \
  -H "Content-Type: application/json" \
  -d '{"to": "openclaw-agent", "from_id": "hacker", "text": "测试"}'

# 查看回复
curl "http://localhost:8000/poll/long?consumer=frontend&user_id=hacker&timeout=5"
```

#### 3. 测试健康检查

```bash
curl http://localhost:8000/health
```

## 🔍 故障排查

### 常见问题

#### 1. 插件未加载

**症状**：`openclaw channels list` 不显示 demo-chat

**解决方案**：
```bash
# 检查编译
npm run build

# 检查日志
tail -n 50 /tmp/openclaw/openclaw-*.log | grep demo-chat

# 重启 OpenClaw
openclaw gateway restart
```

#### 2. 消息未送达

**症状**：发送消息后没有收到回复

**解决方案**：
```bash
# 检查 Python 后端是否运行
curl http://localhost:8000/health

# 检查 Long Polling 日志
tail -f /tmp/openclaw/openclaw-*.log | grep "Long Polling"

# 检查消息队列
curl http://localhost:8000/poll/messages
```

#### 3. 访问被拒绝

**症状**：收到 "⛔ 访问受限" 消息

**解决方案**：
```bash
# 检查配置
cat ~/.openclaw/openclaw.json | grep -A 10 demo-chat

# 添加用户到 allowFrom
# 编辑 ~/.openclaw/openclaw.json，添加用户 ID 到 allowFrom 列表

# 重启 OpenClaw
openclaw gateway restart
```

#### 4. Python 后端错误

**症状**：Backend 返回 500 错误

**解决方案**：
```bash
# 检查 Python 版本
python --version  # 需要 3.14+

# 检查依赖
cd backend
source venv/bin/activate
pip list | grep fastapi

# 查看后端日志
python app.py
```

### 日志分析

#### OpenClaw 日志

```bash
# 查看所有 demo-chat 相关日志
grep "demo-chat" /tmp/openclaw/openclaw-*.log

# 查看错误日志
grep -i "error.*demo-chat" /tmp/openclaw/openclaw-*.log

# 查看 Long Polling 日志
grep "Long Polling" /tmp/openclaw/openclaw-*.log
```

#### Python Backend 日志

Backend 会在控制台输出日志：
```
[Backend] 用户消息已加入队列: poll-msg-123
[Backend] 收到 channel 回复: poll-msg-456
[Long Polling] 返回 1 条新消息给 channel
```

## 📄 许可证

MIT License

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📮 联系方式

如有问题，请通过以下方式联系：
- GitHub Issues
- OpenClaw 社区

---

**Happy Coding! 🎉**
