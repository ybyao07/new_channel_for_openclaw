import { createChannelPluginBase } from "openclaw/plugin-sdk/core";
import type { OpenClawConfig } from "openclaw/plugin-sdk/core";

export const DEMO_CHAT_CHANNEL = "demo-chat" as const;

export type ResolvedDemoChatAccount = {
  accountId: string | null;
  token?: string;
  baseUrl?: string | string;
  allowFrom: string[];
  dmPolicy: string | undefined;
};

export function listDemoChatAccountIds(cfg: OpenClawConfig): string[] {
  const section = (cfg.channels as Record<string, any>)?.[DEMO_CHAT_CHANNEL];
  if (!section) return [];
  // 不再检查 token，只要有配置就返回
  return ["default"];
}

export function resolveDemoChatAccount(
  cfg: OpenClawConfig,
  accountId?: string | null,
): ResolvedDemoChatAccount {
  const section = (cfg.channels as Record<string, any>)?.[DEMO_CHAT_CHANNEL];
  const token = section?.token;
  const baseUrl = section?.baseUrl || "http://localhost:8000";

  // if (!token) {
  //   throw new Error("demo-chat: token is required");
  // }
  
  return {
    accountId: accountId ?? null,
    token,
    baseUrl,
    allowFrom: section?.allowFrom ?? [],
    dmPolicy: section?.dmSecurity,
  };
}

export function inspectDemoChatAccount(cfg: OpenClawConfig, accountId?: string | null) {
  const section = (cfg.channels as Record<string, any>)?.[DEMO_CHAT_CHANNEL];
  const hasConfig = Boolean(section);
  return {
    enabled: hasConfig,
    configured: hasConfig,
    tokenStatus: section?.token ? "available" : "not_required",
  };
}

export function createDemoChatPluginBase(setup: any) {
  return createChannelPluginBase({
    id: DEMO_CHAT_CHANNEL,
    meta: {
      id: DEMO_CHAT_CHANNEL,
      label: "Demo Chat",
      selectionLabel: "Demo Chat",
      docsPath: "/plugins/demo-chat",
      blurb: "A demo channel plugin for OpenClaw development",
    },
    capabilities: {
      chatTypes: ["direct", "channel"],
      polls: true,
      reactions: false,
      threads: false,
      media: true,
    },
    config: {
      listAccountIds: listDemoChatAccountIds,
      resolveAccount: resolveDemoChatAccount,
      inspectAccount: inspectDemoChatAccount,
      isConfigured: (account: ResolvedDemoChatAccount) => true,
    },
    setup,
  });
}
