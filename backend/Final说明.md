- backend/app.py :

- 添加 sent_messages 列表
- 修改 /chat/send 接口，将消息同时加入两个队列
- 添加 /poll/reply 接口，接收 channel 的回复
- src/channel.ts :

- 完善 inbound 逻辑
- 实现消息接收、处理和回复的完整流程
- src/client.ts :

- 添加 sendReply 方法
- 实现发送回复到 Python backend

用户 → HTTP POST → Python backend → 消息队列
                                    ↑
                                    │ HTTP Polling (每5秒)
                                    │
                            demo-chat channel
                                    ↓
                            OpenClaw AI Agent
                                    ↓
                            demo-chat channel
                                    ↓
                        HTTP POST /poll/reply
                                    ↓
                            Python backend
                                    ↓
                            消息队列
                                    ↓
                        前端 HTTP Polling 获取

### 🚀 测试步骤
1. 启动 Python backend
2. 启动 OpenClaw Gateway
3. 发送消息测试
4. 查看消息流转