import { defineChannelPluginEntry, type OpenClawPluginApi } from "openclaw/plugin-sdk/core";
import { demoChatPlugin } from "./src/channel.js";
import { setDemoChatRuntime } from "./src/runtime.js";
import { startLongPolling, stopLongPolling } from "./src/long-polling-service.js";

export { demoChatPlugin } from "./src/channel.js";
export { setDemoChatRuntime } from "./src/runtime.js";

// 使用模块级别标记，确保日志只输出一次
let hasLogged = false;

export default defineChannelPluginEntry({
  id: "demo-chat",
  name: "Demo Chat Channel",
  description: "A demo channel plugin for OpenClaw development",
  plugin: demoChatPlugin,
  setRuntime: setDemoChatRuntime,
  registerFull(api: OpenClawPluginApi) {
    // if (!hasLogged) {
      console.log("[demo-chat] Registering Demo Chat Channel plugin");
    //   hasLogged = true;
    // }
    
    api.registerService({
      id: "demo-chat-long-polling",
      start: () => {
        console.log("[demo-chat] Starting Long Polling service...");
        startLongPolling(api);
      },
      stop: () => {
        console.log("[demo-chat] Stopping Long Polling service...");
        stopLongPolling();
      }
    });
    
    // if (!hasLogged) {
      console.log("[demo-chat] Plugin registered successfully");
    // }
  },
});
