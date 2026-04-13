# Demo Chat Android App

一个基于 OpenClaw 的 Android 聊天应用，通过 HTTP Long Polling 实现实时消息通信。

## 功能特性

- ✅ **消息发送**：向 OpenClaw 发送消息并接收回复
- ✅ **Long Polling**：使用 HTTP Long Polling 实现实时消息接收
- ✅ **连接状态监控**：实时显示连接状态
- ✅ **队列统计**：查看消息队列状态
- ✅ **自动轮询**：可配置的自动消息轮询
- ✅ **消息管理**：清空消息、刷新状态

## 技术栈

- **Kotlin** - 主要开发语言
- **Coroutines** - 异步编程
- **OkHttp** - 网络请求
- **Gson** - JSON 解析
- **Material Design 3** - UI 设计
- **ViewModel & LiveData** - 架构组件

## 项目结构

```
android/
├── app/
│   ├── src/main/
│   │   ├── java/com/example/demochat/
│   │   │   ├── api/              # API 客户端
│   │   │   ├── model/            # 数据模型
│   │   │   ├── viewmodel/        # ViewModel
│   │   │   └── ui/               # UI 组件
│   │   └── res/                  # 资源文件
│   └── build.gradle              # 模块配置
├── build.gradle                  # 项目配置
└── settings.gradle               # 项目设置
```

## 快速开始

### 1. 环境要求

- Android Studio Hedgehog | 2023.1.1 或更高版本
- JDK 17+
- Android SDK 34
- Gradle 8.2+

### 2. 克隆项目

```bash
cd /Users/ybyao07/Documents/openclaw学习/new_channel_for_openclaw/android
```

### 3. 打开项目

**重要：请使用Android Studio打开项目，它会自动处理Gradle Wrapper配置**

1. 打开 Android Studio
2. 选择 "Open" 或 "File -> Open"
3. 选择 `android` 目录（`/Users/ybyao07/Documents/openclaw学习/new_channel_for_openclaw/android`）
4. 点击 "OK"
5. Android Studio会自动检测到这是Gradle项目，并提示下载Gradle Wrapper
6. 点击 "OK" 或 "Download" 让Android Studio自动下载和配置Gradle
7. 等待 Gradle 同步完成（首次可能需要几分钟）

**如果遇到Gradle同步问题：**
- 确保网络连接正常
- 如果下载慢，可以配置国内镜像源
- 点击 "File -> Sync Project with Gradle Files" 重试

### 4. 配置服务器地址

编辑 `app/src/main/java/com/example/demochat/api/DemoChatApi.kt`，修改 `baseUrl`：

```kotlin
class DemoChatApi(
    private val baseUrl: String = "http://YOUR_SERVER_IP:8000"
) {
    // ...
}
```

### 5. 运行应用

1. 连接 Android 设备或启动模拟器
2. 点击 Android Studio 的 "Run" 按钮
3. 应用将自动安装并启动

## 使用说明

### 基本使用

1. **设置用户ID**：点击设置按钮，输入您的用户ID（必须在 OpenClaw 的 allowFrom 列表中）
2. **发送消息**：在输入框中输入消息，点击发送按钮
3. **接收回复**：开启自动轮询，应用将自动接收 OpenClaw 的回复
4. **查看状态**：顶部状态栏显示连接状态和队列统计

### 功能说明

#### 连接状态
- 🟢 **已连接**：服务器连接正常
- 🟡 **连接中**：正在尝试连接
- 🔴 **未连接**：服务器不可达
- ⚠️ **连接错误**：连接失败，显示错误信息

#### 消息类型
- 👤 **用户消息**：您发送的消息，显示在右侧
- 🤖 **OpenClaw 回复**：AI 回复，显示在左侧
- 🚫 **访问拒绝**：用户ID不在允许列表中

## 配置说明

### OpenClaw 配置

确保 OpenClaw 配置文件 `~/.openclaw/openclaw.json` 中包含以下配置：

```json
{
  "channels": {
    "demo-chat": {
      "enabled": true,
      "baseUrl": "http://YOUR_SERVER_IP:8000",
      "allowFrom": ["user1", "user2"],
      "dmSecurity": "allowlist"
    }
  }
}
```

### 网络配置

应用使用 HTTP 明文传输，已在 `AndroidManifest.xml` 中配置：

```xml
android:usesCleartextTraffic="true"
```

## 开发指南

### 修改服务器地址

在 `DemoChatApi.kt` 中修改 `baseUrl` 参数。

### 自定义主题

编辑 `res/values/themes.xml` 修改应用主题颜色。

### 添加新功能

1. **数据模型**：在 `model/` 目录添加新的数据类
2. **API 接口**：在 `api/DemoChatApi.kt` 添加新的 API 方法
3. **业务逻辑**：在 `viewmodel/ChatViewModel.kt` 添加新的功能
4. **UI 组件**：在 `ui/` 目录添加新的 Activity 或 Fragment

## 故障排查

### 1. 无法连接服务器

**检查项**：
- 服务器是否正在运行：`curl http://YOUR_SERVER_IP:8000/health`
- 防火墙是否开放 8000 端口
- 手机和服务器是否在同一网络
- 是否使用正确的 IP 地址

### 2. 消息发送失败

**检查项**：
- 用户ID是否在 allowFrom 列表中
- 查看应用日志：Android Studio Logcat
- 查看 backend 日志

### 3. 收不到回复

**检查项**：
- 自动轮询是否开启
- OpenClaw Gateway 是否运行：`openclaw gateway status`
- channel_plugin 是否正常：`openclaw plugins list | grep demo-chat`

## 构建APK

### Debug APK

```bash
./gradlew assembleDebug
```

APK 位置：`app/build/outputs/apk/debug/app-debug.apk`

### Release APK

```bash
./gradlew assembleRelease
```

APK 位置：`app/build/outputs/apk/release/app-release.apk`

## 许可证

本项目仅供学习和演示使用。

## 相关链接

- [OpenClaw 官方文档](https://docs.openclaw.ai)
- [项目主 README](../README.md)
- [Backend README](../backend/README.md)
- [Web Frontend README](../webfront/README.md)
