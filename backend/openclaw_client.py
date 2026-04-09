import asyncio
import json
from typing import Optional, Dict, Any, Callable
from dataclasses import dataclass
import websockets
from websockets.client import WebSocketClientProtocol


@dataclass
class OpenClawConfig:
    gateway_url: str = "ws://127.0.0.1:18789"
    gateway_token: str = "C9F8FF91F35342308197C46E53BEBD9D"
    channel: str = "demo-chat"


class OpenClawClient:
    def __init__(self, config: OpenClawConfig):
        self.config = config
        self.ws: Optional[WebSocketClientProtocol] = None
        self.message_id = 0
        self.pending_responses: Dict[int, asyncio.Future] = {}
        self.message_handlers: list[Callable] = []
        self._running = False
        self._receive_task: Optional[asyncio.Task] = None

    async def connect(self):
        if self.ws and self.ws.open:
            return

        headers = {
            "Authorization": f"Bearer {self.config.gateway_token}"
        }

        self.ws = await websockets.connect(
            self.config.gateway_url,
            extra_headers=headers
        )
        self._running = True
        self._receive_task = asyncio.create_task(self._receive_messages())
        print(f"✅ 已连接到 OpenClaw Gateway: {self.config.gateway_url}")

    async def disconnect(self):
        self._running = False
        if self._receive_task:
            self._receive_task.cancel()
            try:
                await self._receive_task
            except asyncio.CancelledError:
                pass

        if self.ws:
            await self.ws.close()
            self.ws = None
        print("🔌 已断开 OpenClaw Gateway 连接")

    async def _receive_messages(self):
        try:
            async for message in self.ws:
                try:
                    data = json.loads(message)
                    
                    if "id" in data and data["id"] in self.pending_responses:
                        future = self.pending_responses.pop(data["id"])
                        future.set_result(data)
                    else:
                        for handler in self.message_handlers:
                            await handler(data)
                            
                except json.JSONDecodeError as e:
                    print(f"❌ JSON 解析错误: {e}")
                except Exception as e:
                    print(f"❌ 处理消息错误: {e}")
        except websockets.exceptions.ConnectionClosed:
            print("⚠️ WebSocket 连接已关闭")
            self._running = False
        except Exception as e:
            print(f"❌ 接收消息错误: {e}")
            self._running = False

    def add_message_handler(self, handler: Callable):
        self.message_handlers.append(handler)

    def remove_message_handler(self, handler: Callable):
        if handler in self.message_handlers:
            self.message_handlers.remove(handler)

    async def send_message(self, to: str, text: str, timeout: float = 30.0) -> Dict[str, Any]:
        if not self.ws or not self.ws.open:
            raise RuntimeError("未连接到 OpenClaw Gateway")

        self.message_id += 1
        message_id = self.message_id

        message = {
            "jsonrpc": "2.0",
            "id": message_id,
            "method": "chat.send",
            "params": {
                "channel": self.config.channel,
                "to": to,
                "text": text
            }
        }

        future = asyncio.Future()
        self.pending_responses[message_id] = future

        await self.ws.send(json.dumps(message))
        
        try:
            response = await asyncio.wait_for(future, timeout=timeout)
            return response
        except asyncio.TimeoutError:
            self.pending_responses.pop(message_id, None)
            raise TimeoutError(f"等待响应超时 (message_id={message_id})")

    async def get_history(self, limit: int = 10, timeout: float = 30.0) -> Dict[str, Any]:
        if not self.ws or not self.ws.open:
            raise RuntimeError("未连接到 OpenClaw Gateway")

        self.message_id += 1
        message_id = self.message_id

        message = {
            "jsonrpc": "2.0",
            "id": message_id,
            "method": "chat.history",
            "params": {
                "channel": self.config.channel,
                "limit": limit
            }
        }

        future = asyncio.Future()
        self.pending_responses[message_id] = future

        await self.ws.send(json.dumps(message))
        
        try:
            response = await asyncio.wait_for(future, timeout=timeout)
            return response
        except asyncio.TimeoutError:
            self.pending_responses.pop(message_id, None)
            raise TimeoutError(f"等待响应超时 (message_id={message_id})")

    async def health_check(self, timeout: float = 5.0) -> Dict[str, Any]:
        if not self.ws or not self.ws.open:
            raise RuntimeError("未连接到 OpenClaw Gateway")

        self.message_id += 1
        message_id = self.message_id

        message = {
            "jsonrpc": "2.0",
            "id": message_id,
            "method": "health"
        }

        future = asyncio.Future()
        self.pending_responses[message_id] = future

        await self.ws.send(json.dumps(message))
        
        try:
            response = await asyncio.wait_for(future, timeout=timeout)
            return response
        except asyncio.TimeoutError:
            self.pending_responses.pop(message_id, None)
            raise TimeoutError(f"健康检查超时 (message_id={message_id})")

    @property
    def is_connected(self) -> bool:
        return self.ws is not None and self.ws.open and self._running
