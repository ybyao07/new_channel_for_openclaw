import type { PluginRuntime } from "openclaw/plugin-sdk/core";
import { createPluginRuntimeStore } from "openclaw/plugin-sdk/runtime-store";

const runtimeStore = createPluginRuntimeStore<PluginRuntime>("Demo Chat runtime not initialized");

export function setDemoChatRuntime(next: PluginRuntime): void {
  runtimeStore.setRuntime(next);
}

export function getDemoChatRuntime(): PluginRuntime {
  return runtimeStore.getRuntime();
}
