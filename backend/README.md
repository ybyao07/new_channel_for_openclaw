# Demo Chat Backend

一个独立的 Python 后端服务，为 OpenClaw demo-chat 渠道插件提供 HTTP Polling 和 WebSocket 通信支持。

## 📖 目录

- [项目介绍](#项目介绍)
- [功能特性](#功能特性)
- [技术架构](#技术架构)
- [安装配置](#安装配置)
- [API 文档](#api-文档)
- [使用示例](#使用示例)
- [消息流程](#消息流程)
- [开发指南](#开发指南)
- [故障排查](#故障排查)
- [许可证](#许可证)

## 🎯 项目介绍

Demo Chat Backend 是一个基于 FastAPI 构建的轻量级消息转发服务，主要用于：

- 🔄 **消息队列管理**：管理用户消息和 OpenClaw 回复的消息队列
- 📡 **HTTP Polling**：提供 Long Polling 机制实现实时消息通信
- 🔌 **WebSocket 支持**：支持 WebSocket 实时双向通信
- 🛡️ **REST API**：提供完整的 RESTful API 接口

该服务作为 OpenClaw demo-chat 插件的后端，负责消息的中转和存储。

## ✨ 功能特性

### 核心功能

- ✅ **消息队列**：基于内存的消息队列，支持多用户隔离
- ✅ **Long Polling**：支持长达 30 秒的 Long Polling 请求
- ✅ **消息确认**：ACK 机制确保消息可靠传递
- ✅ **WebSocket**：实时双向通信支持
- ✅ **多消费者**：支持 channel 和 frontend 两种消费者模式
- ✅ **消息统计**：提供消息队列统计信息

### 技术特性

- 🚀 **FastAPI**：高性能异步 Web 框架
- 🔄 **异步处理**：基于 asyncio 的异步事件机制
- 📊 **自动文档**：Swagger UI 自动生成 API 文档
- 🛡️ **CORS 支持**：跨域资源共享配置
- 📝 **类型提示**：完整的类型注解和 Pydantic 模型

## 🏗️ 技术架构

### 系统架构

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│  Web 前端   │◄───────►│   Backend    │◄───────►│  OpenClaw   │
│             │  HTTP   │   (FastAPI)  │  HTTP   │   Plugin    │
│             │  WS     │              │         │             │
└─────────────┘         └──────────────┘         └─────────────┘
                              │
                              ▼
                        ┌──────────┐
                        │  Message │
                        │  Queues  │
                        └──────────┘
```

### 消息流程

```
1. 用户发送消息
   Web Frontend → POST /chat/send → Message Queue

2. OpenClaw 获取消息
   OpenClaw Plugin → GET /poll/long → Message Queue

3. OpenClaw 处理消息
   OpenClaw Plugin → AI Processing

4. OpenClaw 发送回复
   OpenClaw Plugin → POST /poll/reply → Message Queue

5. 用户获取回复
   Web Frontend → GET /poll/long → Message Queue
```

### 核心组件

#### 1. 消息队列（Message Queues）

```python
message_queues: Dict[str, List[Dict]] = defaultdict(list)
```

- 按 `to` 字段分组存储消息
- 每个用户/接收者有独立的消息队列
- 支持消息的追加、查询和删除

#### 2. 事件通知（Message Events）

```python
message_events: Dict[str, asyncio.Event] = defaultdict(asyncio.Event)
```

- 使用 asyncio.Event 实现消息通知
- 支持 channel 和 frontend 两种消费者
- Long Polling 等待新消息到达

#### 3. WebSocket 客户端管理

```python
websocket_clients: List[WebSocket] = []
```

- 维护活跃的 WebSocket 连接
- 支持实时消息推送
- 自动处理连接断开

## 📦 安装配置

### 前置要求

- Python 3.14+
- pip 包管理器

### 安装步骤

#### 1. 创建虚拟环境

```bash
cd /Users/ybyao07/Documents/openclaw学习/new_channel/backend
python -m venv venv
```

#### 2. 激活虚拟环境

**macOS/Linux:**
```bash
source venv/bin/activate
```

**Windows:**
```bash
venv\Scripts\activate
```

#### 3. 安装依赖

```bash
pip install -r requirements.txt
```

#### 4. 启动服务

```bash
python app.py
```

服务将在 `http://localhost:8000` 启动。

### 配置说明

#### 环境变量

```bash
# 可选：设置主机地址
export HOST=0.0.0.0

# 可选：设置端口
export PORT=8000

# 可选：设置日志级别
export LOG_LEVEL=info
```

#### 启动参数

```python
uvicorn.run(
    "app:app",
    host="0.0.0.0",      # 监听地址
    port=8000,           # 监听端口
    reload=True,         # 自动重载（开发模式）
    log_level="info"     # 日志级别
)
```

## 📚 API 文档

### 访问 API 文档

启动服务后，访问以下地址：

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

### API 端点

#### 根路径

```
GET /
```

**响应示例:**
```json
{
  "service": "Demo Chat Backend",
  "version": "2.0.0",
  "status": "running",
  "features": ["HTTP Polling", "WebSocket", "REST API"],
  "description": "独立的 Python 后端服务，通过 HTTP Polling 与 demo-chat channel 插件通信"
}
```

---

#### 健康检查

```
GET /health
```

**响应示例:**
```json
{
  "status": "healthy",
  "openclaw_connected": true
}
```

---

#### 发送消息

```
POST /chat/send
```

**请求体:**
```json
{
  "to": "openclaw-agent",
  "from_id": "user1",
  "text": "你好"
}
```

**响应示例:**
```json
{
  "success": true,
  "message_id": "poll-msg-1-1234567890",
  "response": {
    "status": "queued",
    "message_id": "poll-msg-1-1234567890"
  }
}
```

---

#### Long Polling 获取消息

```
GET /poll/long
```

**查询参数:**
- `last_message_id` (可选): 上次收到的消息 ID
- `consumer` (可选): 消费者类型 (`channel` 或 `frontend`)
- `timeout` (可选): 超时时间（秒），默认 30
- `user_id` (可选): 用户 ID（frontend 模式必需）

**响应示例:**
```json
{
  "messages": [
    {
      "id": "poll-msg-2-1234567891",
      "from": "openclaw",
      "to": "user1",
      "text": "你好！有什么可以帮助你的吗？",
      "timestamp": 1234567891
    }
  ],
  "last_message_id": "poll-msg-2-1234567891",
  "timeout": false
}
```

---

#### 确认消息

```
POST /poll/ack
```

**请求体:**
```json
{
  "message_id": "poll-msg-1-1234567890"
}
```

**响应示例:**
```json
{
  "success": true,
  "message_id": "poll-msg-1-1234567890",
  "removed_count": 1
}
```

---

#### 发送回复

```
POST /poll/reply
```

**请求体:**
```json
{
  "from": "openclaw",
  "to": "user1",
  "text": "这是回复消息"
}
```

**响应示例:**
```json
{
  "success": true,
  "message_id": "poll-msg-3-1234567892"
}
```

---

#### 获取消息统计

```
GET /poll/stats
```

**响应示例:**
```json
{
  "total_queues": 3,
  "queues": {
    "openclaw-agent": {
      "message_count": 5,
      "oldest_message": "poll-msg-1-1234567890",
      "newest_message": "poll-msg-5-1234567894"
    },
    "user1": {
      "message_count": 2,
      "oldest_message": "poll-msg-2-1234567891",
      "newest_message": "poll-msg-4-1234567893"
    }
  }
}
```

---

#### 获取聊天历史

```
GET /chat/history?limit=10
```

**响应示例:**
```json
{
  "success": true,
  "messages": [
    {
      "id": "poll-msg-2-1234567891",
      "role": "assistant",
      "content": "你好！有什么可以帮助你的吗？",
      "timestamp": 1234567891
    },
    {
      "id": "poll-msg-1-1234567890",
      "role": "user",
      "content": "你好",
      "timestamp": 1234567890
    }
  ]
}
```

---

#### WebSocket 连接

```
WS /ws
```

**连接示例:**
```javascript
const ws = new WebSocket('ws://localhost:8000/ws');

ws.onopen = () => {
  console.log('WebSocket connected');
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log('Received:', message);
};

// 发送消息
ws.send(JSON.stringify({
  type: 'send',
  to: 'openclaw-agent',
  text: 'Hello via WebSocket'
}));
```

## 💡 使用示例

### Python 客户端示例

```python
import requests
import time

BASE_URL = "http://localhost:8000"

# 发送消息
response = requests.post(f"{BASE_URL}/chat/send", json={
    "to": "openclaw-agent",
    "from_id": "user1",
    "text": "你好"
})
print("发送消息:", response.json())

# Long Polling 获取回复
last_message_id = None
while True:
    params = {
        "consumer": "frontend",
        "user_id": "user1",
        "timeout": 30
    }
    if last_message_id:
        params["last_message_id"] = last_message_id
    
    response = requests.get(f"{BASE_URL}/poll/long", params=params)
    data = response.json()
    
    if data["messages"]:
        for msg in data["messages"]:
            print(f"收到消息: {msg['from']}: {msg['text']}")
            last_message_id = msg["id"]
            
            # 确认消息
            requests.post(f"{BASE_URL}/poll/ack", json={
                "message_id": msg["id"]
            })
    else:
        print("超时，继续轮询...")
```

### JavaScript 客户端示例

```javascript
const BASE_URL = "http://localhost:8000";

// 发送消息
async function sendMessage(to, fromId, text) {
  const response = await fetch(`${BASE_URL}/chat/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to, from_id: fromId, text })
  });
  return response.json();
}

// Long Polling
async function longPoll(userId, lastMessageId = null) {
  const params = new URLSearchParams({
    consumer: 'frontend',
    user_id: userId,
    timeout: 30
  });
  
  if (lastMessageId) {
    params.append('last_message_id', lastMessageId);
  }
  
  const response = await fetch(`${BASE_URL}/poll/long?${params}`);
  return response.json();
}

// 使用示例
(async () => {
  // 发送消息
  await sendMessage('openclaw-agent', 'user1', '你好');
  
  // 轮询获取回复
  let lastId = null;
  while (true) {
    const data = await longPoll('user1', lastId);
    
    if (data.messages.length > 0) {
      data.messages.forEach(msg => {
        console.log(`${msg.from}: ${msg.text}`);
        lastId = msg.id;
      });
    }
  }
})();
```

### cURL 示例

```bash
# 发送消息
curl -X POST http://localhost:8000/chat/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "openclaw-agent",
    "from_id": "user1",
    "text": "你好"
  }'

# Long Polling 获取消息
curl "http://localhost:8000/poll/long?consumer=frontend&user_id=user1&timeout=30"

# 确认消息
curl -X POST http://localhost:8000/poll/ack \
  -H "Content-Type: application/json" \
  -d '{"message_id": "poll-msg-1-1234567890"}'

# 发送回复
curl -X POST http://localhost:8000/poll/reply \
  -H "Content-Type: application/json" \
  -d '{
    "from": "openclaw",
    "to": "user1",
    "text": "这是回复消息"
  }'

# 查看统计
curl http://localhost:8000/poll/stats
```

## 🔄 消息流程

### 完整的消息处理流程

```
┌─────────────────────────────────────────────────────────────┐
│                     消息发送流程                              │
└─────────────────────────────────────────────────────────────┘

1. 用户发送消息
   ┌──────────┐
   │ Web 前端 │
   └────┬─────┘
        │ POST /chat/send
        ▼
   ┌──────────┐
   │ Backend  │  生成消息 ID
   │          │  添加到 message_queues[to]
   │          │  触发 message_events["channel"]
   └────┬─────┘
        │
        ▼
   ┌──────────┐
   │  Queue   │  message_queues["openclaw-agent"] = [msg1, msg2, ...]
   └──────────┘

2. OpenClaw 获取消息
   ┌──────────┐
   │ OpenClaw │
   │  Plugin  │
   └────┬─────┘
        │ GET /poll/long?consumer=channel
        ▼
   ┌──────────┐
   │ Backend  │  等待 message_events["channel"]
   │          │  返回新消息
   └────┬─────┘
        │
        ▼
   ┌──────────┐
   │  Queue   │  返回 message_queues 中的消息
   └──────────┘

3. OpenClaw 处理消息
   ┌──────────┐
   │ OpenClaw │
   │   AI     │  处理消息生成回复
   └────┬─────┘
        │
        ▼
   ┌──────────┐
   │  Reply   │  "你好！有什么可以帮助你的吗？"
   └──────────┘

4. OpenClaw 发送回复
   ┌──────────┐
   │ OpenClaw │
   │  Plugin  │
   └────┬─────┘
        │ POST /poll/reply
        ▼
   ┌──────────┐
   │ Backend  │  生成消息 ID
   │          │  添加到 message_queues[to]
   │          │  触发 message_events["frontend"]
   └────┬─────┘
        │
        ▼
   ┌──────────┐
   │  Queue   │  message_queues["user1"] = [reply1, reply2, ...]
   └──────────┘

5. 用户获取回复
   ┌──────────┐
   │ Web 前端 │
   └────┬─────┘
        │ GET /poll/long?consumer=frontend&user_id=user1
        ▼
   ┌──────────┐
   │ Backend  │  等待 message_events["frontend"]
   │          │  返回新消息
   └────┬─────┘
        │
        ▼
   ┌──────────┐
   │  Queue   │  返回 message_queues["user1"] 中的消息
   └──────────┘
```

### 消息确认机制

```
消息处理完成
     │
     ▼
POST /poll/ack
     │
     ▼
从队列中删除消息
     │
     ▼
防止重复处理
```

## 🔧 开发指南

### 项目结构

```
backend/
├── app.py              # 主应用文件
├── models.py           # Pydantic 数据模型
├── requirements.txt    # Python 依赖
├── start.sh            # 启动脚本
├── test_api.py         # API 测试
├── test_polling.py     # Polling 测试
└── client_example.py   # 客户端示例
```

### 添加新的 API 端点

```python
@app.post("/new-endpoint", tags=["Custom"])
async def new_endpoint(request: dict):
    # 处理逻辑
    return {"success": True}
```

### 添加新的数据模型

在 `models.py` 中定义：

```python
from pydantic import BaseModel

class NewRequest(BaseModel):
    field1: str
    field2: int

class NewResponse(BaseModel):
    success: bool
    data: dict
```

### 自定义中间件

```python
from fastapi import Request

@app.middleware("http")
async def custom_middleware(request: Request, call_next):
    # 前置处理
    response = await call_next(request)
    # 后置处理
    return response
```

### 添加定时任务

```python
import asyncio

async def periodic_task():
    while True:
        # 执行定时任务
        print("执行定时任务...")
        await asyncio.sleep(60)  # 每 60 秒执行一次

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(periodic_task())
```

## 🔍 故障排查

### 常见问题

#### 1. 端口被占用

**症状:**
```
OSError: [Errno 48] Address already in use
```

**解决方案:**
```bash
# 查找占用端口的进程
lsof -i :8000

# 终止进程
kill -9 <PID>

# 或使用其他端口
python -c "import uvicorn; uvicorn.run('app:app', port=8001)"
```

#### 2. 依赖安装失败

**症状:**
```
ERROR: Could not find a version that satisfies the requirement fastapi
```

**解决方案:**
```bash
# 升级 pip
pip install --upgrade pip

# 使用国内镜像
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
```

#### 3. 消息队列堆积

**症状:**
- 内存占用过高
- 响应变慢

**解决方案:**
```bash
# 查看队列统计
curl http://localhost:8000/poll/stats

# 重启服务清空队列
python app.py
```

#### 4. Long Polling 超时

**症状:**
- 请求一直挂起
- 返回 timeout: true

**解决方案:**
- 检查 OpenClaw 插件是否正常运行
- 确认消息是否正确发送到队列
- 查看 Backend 日志输出

### 日志调试

```python
# 在 app.py 中添加详细日志
import logging

logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

logger = logging.getLogger(__name__)

@app.post("/chat/send")
async def send_message(request: SendMessageRequest):
    logger.debug(f"收到消息: {request}")
    # ...
```

### 性能监控

```python
# 添加性能监控中间件
import time

@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    print(f"请求处理时间: {process_time:.3f}s")
    return response
```

## 📊 性能优化

### 1. 消息队列优化

```python
# 限制队列大小
MAX_QUEUE_SIZE = 1000

if len(message_queues[user_id]) >= MAX_QUEUE_SIZE:
    message_queues[user_id].pop(0)  # 移除最旧的消息
```

### 2. 连接池优化

```python
# 使用连接池
from databases import Database

database = Database("sqlite:///./test.db")

@app.on_event("startup")
async def startup():
    await database.connect()

@app.on_event("shutdown")
async def shutdown():
    await database.disconnect()
```

### 3. 异步优化

```python
# 使用异步 I/O
import aiofiles

async def save_message_to_file(message):
    async with aiofiles.open('messages.log', mode='a') as f:
        await f.write(f"{message}\n")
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
