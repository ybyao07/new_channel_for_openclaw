import { createChatChannelPlugin } from "openclaw/plugin-sdk/core";
import { createDemoChatPluginBase, type ResolvedDemoChatAccount } from "./shared.js";
import { createDemoChatClient } from "./client.js";

const demoChatSetupAdapter = {
  applyAccountConfig: (params: any) => {
    return params.cfg;
  },
};

const base = createDemoChatPluginBase(demoChatSetupAdapter);

export const demoChatSetupPlugin = base;

export const demoChatPlugin = createChatChannelPlugin<ResolvedDemoChatAccount>({
  base: {
    ...base,
    capabilities: base.capabilities!,
    config: base.config!,
  },

  security: {
    dm: {
      channelKey: "demo-chat",
      resolvePolicy: (account) => account.dmPolicy,
      resolveAllowFrom: (account) => account.allowFrom,
      defaultPolicy: "allowlist",
    },
  },

  pairing: {
    text: {
      idLabel: "Demo Chat username",
      message: "Send this code to verify your identity:",
      notify: async (params: any) => {
        const client = createDemoChatClient("demo-token", params.account.baseUrl);
        await client.sendDm(params.id, `Pairing code: ${params.message}`);
      },
    },
  },

  threading: { 
    topLevelReplyToMode: "reply" 
  },

  outbound: {
    deliveryMode: "direct",
    sendText: async (params: any) => {
      const client = createDemoChatClient("demo-token", params.account.baseUrl);
      const result = await client.sendMessage(params.to, params.text);
      return { channel: "demo-chat", messageId: result.id };
    },
    sendMedia: async (params: any) => {
      const client = createDemoChatClient("demo-token", params.account.baseUrl);
      const result = await client.sendFile(params.to, params.filePath);
      return { channel: "demo-chat", messageId: result.id };
    },
  },
});

let pollingClient: ReturnType<typeof createDemoChatClient> | null = null;
let isPolling = false;

export function startPolling(onMessage: (message: any) => Promise<void>) {
  if (isPolling) {
    return;
  }
  
  pollingClient = createDemoChatClient("demo-token");
  pollingClient.setMessageCallback(async (message) => {
    console.log(`[demo-chat] 收到消息: ${message.id} from ${message.from}`);
    await onMessage(message);
  });
  
  pollingClient.startPolling(30000);
  isPolling = true;
  console.log("[demo-chat] HTTP Polling started (interval: 5s)");
}

export function stopPolling() {
  if (pollingClient) {
    pollingClient.stopPolling();
    pollingClient = null;
  }
  isPolling = false;
  console.log("[demo-chat] HTTP Polling stopped");
}
