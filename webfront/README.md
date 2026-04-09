# Demo Chat Web Frontend

这是一个基于 HTML/CSS/JavaScript 的前端页面，用于与 Demo Chat Python 后端交互。

## 🎯 功能特性

- ✅ **发送消息**: 通过 HTTP API 发送消息到后端
- ✅ **实时轮询**: 自动轮询获取新消息
- ✅ **消息历史**: 查看历史消息记录
- ✅ **队列状态**: 实时查看消息队列状态
- ✅ **美观界面**: 现代化的聊天界面设计
- ✅ **响应式**: 支持移动端和桌面端

## 🚀 快速开始

### 1. 启动 Python 后端

```bash
cd ../backend
source venv/bin/activate
python app.py
```

### 2. 打开前端页面

直接双击 `index.html` 文件，在浏览器中打开。

### 3. 开始使用

1. 在"接收者"输入框中输入目标 ID（默认：`openclaw-agent`）
2. 在底部输入框中输入消息
3. 点击"发送"按钮或按 Enter 键发送