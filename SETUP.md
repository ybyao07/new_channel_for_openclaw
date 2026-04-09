# channel plugin开发环境设置指南(openclaw version 2026.3.24)

## 步骤 1: 链接本地 OpenClaw 包（需要有源码）

假设你的 OpenClaw 源码项目路径为 `/path/to/openclaw`，请执行：

```bash
# 在 OpenClaw 项目目录下创建全局链接
cd /path/to/openclaw
npm link
```

## 步骤 2: 在 Channel 项目中链接 OpenClaw(假设你的路径为~/code/new_channel_for_openclaw/channel_plugin)

```bash
# 回到这个 channel 项目
cd ~/code/new_channel_for_openclaw/channel_plugin

# 链接本地的 openclaw 包
npm link openclaw

# 安装其他依赖
npm install
```

## 步骤 3: 构建项目

```bash
npm run build
```

## 步骤 4: 在 OpenClaw 中注册这个 Channel

在你的 OpenClaw 配置文件中添加：

```json
{
  "plugins": {
    "allow": [
      "demo-chat"
    ],
    "load": {
      "paths": [
        "~/code/new_channel_for_openclaw/channel_plugin"
      ]
    },
    "entries": {
      "demo-chat": {
        "enabled": true
      }
  },
  "channels": {
    "demo-chat": {
      "enabled": true,
      "backendUrl": "http://localhost:8000",  //修改成backend的公网地址
      "allowFrom": ["user1", "user2"], //按需配置白名单
      "dmSecurity": "allowlist"
    }
  }
}
```

## 开发模式

如果需要持续开发，可以运行：

```bash
npm run dev
```

这会启动 TypeScript 监听模式，自动重新编译修改的文件。

## 查看是否安装成功

``` bash
openclaw gateway restart
openclaw plugins list | grep demo-chat
openclaw channels list | grep demo-chat
```

## 启动backend服务

```bash
cd backend
./start.sh
```

##  开启前端

如果backend服务部署在公网环境，开启前端时需要修改webfront的api.js 中的API_BASE_URL 为带http协议的公网地址
进入webfront，打开index.html

## 常见问题

### Q: npm link 失败怎么办？

确保你有足够的权限。在 macOS/Linux 上可能需要：

```bash
sudo npm link
```

### Q: 如何验证链接是否成功？

运行：

```bash
ls -la node_modules/openclaw
```

如果显示的是一个符号链接指向你的 OpenClaw 项目，说明链接成功。

### Q: 如何取消链接？

```bash
# 在这个项目目录下
npm unlink openclaw

# 在 OpenClaw 项目目录下
npm unlink -g
```
