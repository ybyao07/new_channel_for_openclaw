import asyncio
import os
from typing import List, Dict, Optional
from datetime import datetime
from collections import defaultdict
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from models import (
    SendMessageRequest,
    SendMessageResponse,
    ChatMessage,
    ChatHistoryResponse,
    HealthCheckResponse,
    ErrorResponse
)


message_queues: Dict[str, List[Dict]] = defaultdict(list)
sent_messages: List[Dict] = []
message_counter = 0
websocket_clients: List[WebSocket] = []

message_events: Dict[str, asyncio.Event] = defaultdict(asyncio.Event)


def get_timestamp() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")

def log(message: str):
    print(f"[{get_timestamp()}] {message}")

def get_next_message_id() -> str:
    global message_counter
    message_counter += 1
    return f"poll-msg-{message_counter}-{int(datetime.now().timestamp())}"


def notify_new_message(consumer: str = "channel"):
    if consumer in message_events:
        message_events[consumer].set()
        message_events[consumer].clear()


app = FastAPI(
    title="Demo Chat Backend with HTTP Polling",
    description="独立的 Python 后端服务，提供 HTTP Polling API",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Root"])
async def root():
    return {
        "service": "Demo Chat Backend",
        "version": "2.0.0",
        "status": "running",
        "features": ["HTTP Polling", "WebSocket", "REST API"],
        "description": "独立的 Python 后端服务，通过 HTTP Polling 与 demo-chat channel 插件通信"
    }


@app.get("/health", response_model=HealthCheckResponse, tags=["Health"])
async def health_check():
    return HealthCheckResponse(
        status="healthy",
        openclaw_connected=True
    )


@app.post("/chat/send", response_model=SendMessageResponse, tags=["Chat"])
async def send_message(request: SendMessageRequest):
    poll_message = {
        "id": get_next_message_id(),
        "from": request.from_id,
        "to": request.to,   
        "text": request.text,
        "timestamp": int(datetime.now().timestamp()),
    }
    
    message_queues[request.to].append(poll_message)
    sent_messages.append(poll_message)
    log(f"[Backend] 用户消息已加入队列: {poll_message['id']}")
    
    notify_new_message("channel")
    
    return SendMessageResponse(
        success=True,
        message_id=poll_message["id"],
        response={"status": "queued", "message_id": poll_message["id"]}
    )


@app.get("/chat/history", response_model=ChatHistoryResponse, tags=["Chat"])
async def get_history(limit: int = 10):
    all_messages = []
    for user_id, queue in message_queues.items():
        all_messages.extend(queue)
    
    all_messages.sort(key=lambda x: x["timestamp"], reverse=True)
    recent_messages = all_messages[:limit]
    
    chat_messages = [
        ChatMessage(
            id=msg["id"],
            role="user" if msg["from"] == "user" else "assistant",
            content=msg["text"],
            timestamp=msg["timestamp"]
        )
        for msg in recent_messages
    ]
    
    return ChatHistoryResponse(
        success=True,
        messages=chat_messages
    )


@app.get("/poll/messages", tags=["Polling"])
async def poll_messages(
    last_message_id: Optional[str] = None,
    consumer: Optional[str] = None
):
    messages = []
    
    if consumer == "frontend":
        messages = message_queues.get("user", [])
    elif consumer == "channel":
        for user_id, queue in message_queues.items():
            if user_id != "user":
                messages.extend(queue)
    else:
        for user_id, queue in message_queues.items():
            if last_message_id:
                found = False
                for msg in queue:
                    if msg["id"] == last_message_id:
                        found = True
                        continue
                    if found:
                        messages.append(msg)
            else:
                messages.extend(queue)
    
    if last_message_id and consumer in ["frontend", "channel"]:
        found = False
        filtered_messages = []
        for msg in messages:
            if msg["id"] == last_message_id:
                found = True
                continue
            if found:
                filtered_messages.append(msg)
        messages = filtered_messages
    
    return {
        "messages": messages,
        "last_message_id": messages[-1]["id"] if messages else last_message_id
    }


@app.get("/poll/long", tags=["Polling"])
async def long_poll_messages(
    last_message_id: Optional[str] = None,
    consumer: Optional[str] = "channel",
    timeout: int = 30,
    user_id: Optional[str] = None
):
    """
    Long Polling 端点
    
    参数:
    - last_message_id: 上次收到的消息 ID
    - consumer: 消费者类型 (channel 或 frontend)
    - timeout: 超时时间（秒），默认 30 秒
    - user_id: 用户 ID (frontend 模式下必需)
    
    返回:
    - messages: 新消息列表
    - last_message_id: 最新消息 ID
    - timeout: 是否超时
    """
    start_time = asyncio.get_event_loop().time()
    
    while True:
        messages = []
        
        if consumer == "frontend":
            target_user = user_id if user_id else "user"
            messages = message_queues.get(target_user, [])
        elif consumer == "channel":
            for user_id, queue in message_queues.items():
                if user_id != "user":
                    messages.extend(queue)
        else:
            for user_id, queue in message_queues.items():
                messages.extend(queue)
        
        if last_message_id:
            found = False
            filtered_messages = []
            for msg in messages:
                if msg["id"] == last_message_id:
                    found = True
                    continue
                if found:
                    filtered_messages.append(msg)
            if found:
                messages = filtered_messages
        
        if messages:
            log(f"[Long Polling] 返回 {len(messages)} 条新消息给 {consumer}")
            return {
                "messages": messages,
                "last_message_id": messages[-1]["id"],
                "timeout": False
            }
        
        elapsed = asyncio.get_event_loop().time() - start_time
        if elapsed >= timeout:
            log(f"[Long Polling] 超时，返回空响应给 {consumer}")
            return {
                "messages": [],
                "last_message_id": last_message_id,
                "timeout": True
            }
        
        try:
            await asyncio.wait_for(
                message_events[consumer].wait(),
                timeout=min(5, timeout - elapsed)
            )
        except asyncio.TimeoutError:
            pass


@app.post("/poll/ack", tags=["Polling"])
async def acknowledge_message(request: dict):
    message_id = request.get("message_id")
    
    if not message_id:
        raise HTTPException(status_code=400, detail="message_id is required")
    
    removed_count = 0
    for user_id in message_queues:
        original_length = len(message_queues[user_id])
        message_queues[user_id] = [
            msg for msg in message_queues[user_id]
            if msg["id"] != message_id
        ]
        removed_count += original_length - len(message_queues[user_id])
    
    if removed_count > 0:
        log(f"[Polling] Acknowledged and removed message: {message_id}")
        return {
            "success": True,
            "message_id": message_id,
            "removed_count": removed_count
        }
    else:
        return {
            "success": False,
            "message": "Message not found",
            "message_id": message_id
        }


@app.post("/poll/send", tags=["Polling"])
async def send_and_queue_message(request: SendMessageRequest):
    poll_message = {
        "id": get_next_message_id(),
        "from": request.from_user if hasattr(request, 'from_user') else "user",
        "to": request.to,
        "text": request.text,
        "timestamp": int(datetime.now().timestamp())
    }
    sent_messages.append(poll_message)

    message_queues[request.to].append(poll_message)
    log(f"[Polling] Queued outgoing message: {poll_message['id']}")
    
    notify_new_message("channel")
    
    return SendMessageResponse(
        success=True,
        message_id=poll_message["id"],
        response={"status": "queued", "message_id": poll_message["id"]}
    )


@app.post("/poll/reply", tags=["Polling"])
async def receive_reply(request: dict):
    from_user = request.get("from")
    to_user = request.get("to")
    text = request.get("text")
    
    if not from_user:
        raise HTTPException(status_code=400, detail="from is required")
    if not to_user:
        raise HTTPException(status_code=400, detail="to is required")
    if not text:
        raise HTTPException(status_code=400, detail="text is required")
    
    reply_message = {
        "id": get_next_message_id(),
        "from": from_user,
        "to": to_user,
        "text": text,
        "timestamp": int(datetime.now().timestamp())
    }
    
    message_queues[to_user].append(reply_message)
    log(f"[Backend] 收到 channel 回复: {reply_message['id']}")
    
    notify_new_message("frontend")
    
    for ws_client in websocket_clients:
        try:
            await ws_client.send_json(reply_message)
        except Exception as e:
            log(f"❌ 发送 WebSocket 消息失败: {e}")
    
    return {
        "success": True,
        "message_id": reply_message["id"]
    }


@app.get("/poll/stats", tags=["Polling"])
async def get_polling_stats():
    stats = {
        "total_queues": len(message_queues),
        "queues": {}
    }
    
    for user_id, queue in message_queues.items():
        stats["queues"][user_id] = {
            "message_count": len(queue),
            "oldest_message": queue[0]["id"] if queue else None,
            "newest_message": queue[-1]["id"] if queue else None
        }
    
    return stats


@app.get("/poll/queues", tags=["Polling"])
async def get_queues_detail():
    result = {
        "total_queues": len(message_queues),
        "queues": {}
    }
    
    for user_id, queue in message_queues.items():
        result["queues"][user_id] = {
            "message_count": len(queue),
            "messages": queue
        }
    
    return result


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    websocket_clients.append(websocket)
    
    try:
        while True:
            data = await websocket.receive_text()
            
            try:
                import json
                message = json.loads(data)
                
                if message.get("type") == "send":
                    to = message.get("to", "user1")
                    text = message.get("text", "")
                    
                    if text:
                        poll_message = {
                            "id": get_next_message_id(),
                            "from": "user",
                            "to": to,
                            "text": text,
                            "timestamp": int(datetime.now().timestamp())
                        }
                        
                        message_queues[to].append(poll_message)
                        await websocket.send_json({
                            "success": True,
                            "message_id": poll_message["id"]
                        })
                        
            except json.JSONDecodeError:
                await websocket.send_json({
                    "error": "Invalid JSON format"
                })
            except Exception as e:
                await websocket.send_json({
                    "error": str(e)
                })
                
    except WebSocketDisconnect:
        websocket_clients.remove(websocket)
    except Exception as e:
        if websocket in websocket_clients:
            websocket_clients.remove(websocket)


@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorResponse(
            error=exc.detail,
            detail=str(exc.detail)
        ).dict()
    )


if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
