from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class SendMessageRequest(BaseModel):
    to: str = Field(..., description="接收者 ID")
    text: str = Field(..., description="消息内容")
    from_id: Optional[str] = Field("user", description="发送者 ID")
    
    class Config:
        json_schema_extra = {
            "example": {
                "to": "user1",
                "text": "你好，这是一条测试消息！",
                "from_id": "user123"
            }
        }


class SendMessageResponse(BaseModel):
    success: bool = Field(..., description="是否成功")
    message_id: Optional[str] = Field(None, description="消息 ID")
    response: Optional[Dict[str, Any]] = Field(None, description="OpenClaw 响应")
    error: Optional[str] = Field(None, description="错误信息")
    
    class Config:
        json_schema_extra = {
            "example": {
                "success": True,
                "message_id": "msg-123",
                "response": {
                    "jsonrpc": "2.0",
                    "id": 1,
                    "result": {
                        "message": "收到！我是 OpenClaw 助手..."
                    }
                }
            }
        }


class ChatMessage(BaseModel):
    id: str = Field(..., description="消息 ID")
    role: str = Field(..., description="角色 (user/assistant)")
    content: str = Field(..., description="消息内容")
    timestamp: datetime = Field(default_factory=datetime.now, description="时间戳")


class ChatHistoryResponse(BaseModel):
    success: bool = Field(..., description="是否成功")
    messages: Optional[List[ChatMessage]] = Field(None, description="聊天历史")
    error: Optional[str] = Field(None, description="错误信息")


class HealthCheckResponse(BaseModel):
    status: str = Field(..., description="服务状态")
    openclaw_connected: bool = Field(..., description="OpenClaw 连接状态")
    timestamp: datetime = Field(default_factory=datetime.now, description="时间戳")
    
    class Config:
        json_schema_extra = {
            "example": {
                "status": "healthy",
                "openclaw_connected": True,
                "timestamp": "2026-04-03T12:00:00"
            }
        }


class ErrorResponse(BaseModel):
    error: str = Field(..., description="错误信息")
    detail: Optional[str] = Field(None, description="详细错误信息")
    timestamp: datetime = Field(default_factory=datetime.now, description="时间戳")
