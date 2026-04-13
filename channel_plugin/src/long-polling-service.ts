import { getDemoChatRuntime } from "./runtime.js";
import { normalizeAllowFrom, isSenderAllowed } from "./access-control.js";

//const BACKEND_URL = process.env.DEMO_CHAT_BACKEND_URL || "http://localhost:8000";
const POLL_TIMEOUT = 30;

let isRunning = false;
let lastMessageId: string = "";
let apiInstance: any = null;


function getBackendUrl(): string {
  if (!apiInstance || !apiInstance.config) {
    return "http://localhost:8000";
  }
  
  const cfg = apiInstance.config;
  const channelConfig = (cfg.channels as Record<string, any>)?.["demo-chat"] || {};
  return channelConfig.baseUrl || "http://localhost:8000";
}

export function startLongPolling(api: any) {
  if (isRunning) {
    console.log("[demo-chat-long-polling] Already running");
    return;
  }
  
  apiInstance = api;
  isRunning = true;
  console.log(`[demo-chat-long-polling] Starting Long Polling service (backend: ${getBackendUrl()})`);
  
  pollLoop().catch((error) => {
    console.error("[demo-chat-long-polling] Poll loop error:", error);
    isRunning = false;
  });
}

async function pollLoop() {
  while (isRunning) {
    try {
      const backendUrl = getBackendUrl();
      const url = new URL(`${backendUrl}/poll/long`);
      url.searchParams.append('consumer', 'channel');
      url.searchParams.append('timeout', POLL_TIMEOUT.toString());
      if (lastMessageId) {
        url.searchParams.append('last_message_id', lastMessageId);
      }
      
      console.log(`[demo-chat-long-polling] Sending Long Polling request...`);
      
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer demo-token'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json() as {
        messages: Array<{
          id: string;
          from: string;
          to: string;
          text: string;
          timestamp: number;
        }>;
        last_message_id?: string;
        timeout: boolean;
      };
      
      if (data.messages && data.messages.length > 0) {
        console.log(`[demo-chat-long-polling] Received ${data.messages.length} messages`);
        
        for (const message of data.messages) {
          if (!isRunning) break;
          
          console.log(`[demo-chat-long-polling] Processing message: ${message.id} from ${message.from}`);
          
          await processMessage(message);
          
          lastMessageId = message.id;
          
          try {
            const backendUrl = getBackendUrl();
            const ackResponse = await fetch(`${backendUrl}/poll/ack`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer demo-token'
              },
              body: JSON.stringify({ message_id: message.id }),
            });
            
            if (ackResponse.ok) {
              console.log(`[demo-chat-long-polling] Message ${message.id} acknowledged`);
            }
          } catch (ackError) {
            console.error(`[demo-chat-long-polling] Failed to acknowledge message ${message.id}:`, ackError);
          }
        }
      } else if (data.timeout) {
        console.log(`[demo-chat-long-polling] Timeout, no new messages`);
      }
      
    } catch (error) {
      console.error(`[demo-chat-long-polling] Error:`, error);
      if (isRunning) {
        await new Promise(resolve => setTimeout(resolve, 30000));
      }
    }
  }
  
  console.log("[demo-chat-long-polling] Poll loop stopped");
}

async function processMessage(message: {
  id: string;
  from: string;
  to: string;
  text: string;
  timestamp: number;
}) {
  try {
    const rt = getDemoChatRuntime();
    
    if (!rt) {
      console.error(`[demo-chat-long-polling] Runtime not available`);
      return;
    }
    
    console.log(`[demo-chat-long-polling] 📨 Processing: "${message.text}" from ${message.from}`);
    
    const cfg = apiInstance.config;
    
    const channelConfig = (cfg.channels as Record<string, any>)?.["demo-chat"] || {};
    const dmPolicy = channelConfig.dmSecurity || "allowlist";
    const allowFrom = channelConfig.allowFrom || [];
    
    const isOpenClawReply = message.from === "openclaw-agent" || message.from === "assistant";
    
    if (!isOpenClawReply && dmPolicy === "allowlist") {
      const normalizedAllowFrom = normalizeAllowFrom(allowFrom);
      const isAllowed = isSenderAllowed({ allow: normalizedAllowFrom, senderId: message.from });
      
      if (!isAllowed) {
        console.log(`[demo-chat-long-polling] ⛔ Access denied for sender: ${message.from} (dmPolicy=allowlist)`);
        
        try {
         const backendUrl = getBackendUrl();
          const response = await fetch(`${backendUrl}/poll/reply`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer demo-token'
            },
            body: JSON.stringify({
              from: "openclaw-agent",
              to: message.from,
              text: `⛔ 访问受限\n\n您的用户ID：${message.from}\n\n请联系管理员将此ID添加到允许列表中。`,
            }),
          });
          
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          
          console.log(`[demo-chat-long-polling] Access denied message sent to ${message.from}`);
        } catch (error) {
          console.error(`[demo-chat-long-polling] Failed to send access denied message:`, error);
        }
        
        return;
      }
      
      console.log(`[demo-chat-long-polling] ✅ Access granted for sender: ${message.from}`);
    }
    
    const route = rt.channel.routing.resolveAgentRoute({
      cfg,
      channel: "demo-chat",
      accountId: "default",
      peer: {
        kind: "direct",
        id: message.from,
      },
    });
    
    const ctxPayload = rt.channel.reply.finalizeInboundContext({
      Body: message.text,
      BodyForAgent: message.text,
      From: message.from,
      To: message.to,
      SessionKey: route.sessionKey,
      AccountId: route.accountId,
      ChatType: "direct",
      SenderName: message.from,
      SenderId: message.from,
      Provider: "demo-chat",
      Surface: "demo-chat",
      MessageSid: message.id,
      Timestamp: message.timestamp,
    });
    
    await rt.channel.reply.dispatchReplyWithBufferedBlockDispatcher({
      ctx: ctxPayload,
      cfg: cfg,
      dispatcherOptions: {
        deliver: async (payload: any, { kind }: { kind: string }) => {
          console.log(`[demo-chat-long-polling] Delivering ${kind} reply to backend...`);
          
          try {
            const backendUrl = getBackendUrl();
            const response = await fetch(`${backendUrl}/poll/reply`, {              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer demo-token'
              },
              body: JSON.stringify({
                from: "openclaw-agent",
                to: message.from,
                text: payload.text || "",
              }),
            });
            
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            console.log(`[demo-chat-long-polling] Reply sent successfully`);
          } catch (error) {
            console.error(`[demo-chat-long-polling] Failed to send reply:`, error);
          }
        },
        onError: (err: unknown, { kind }: { kind: string }) => {
          const errorMessage = err instanceof Error ? err.message : String(err);
          console.error(`[demo-chat-long-polling] Delivery error for ${kind}:`, errorMessage);
        },
      },
    });
    
    console.log(`[demo-chat-long-polling] Message processed successfully`);
    
  } catch (error) {
    console.error(`[demo-chat-long-polling] Failed to process message:`, error);
  }
}

export function stopLongPolling() {
  isRunning = false;
  apiInstance = null;
  lastMessageId = "";
  
  console.log("[demo-chat-long-polling] Long Polling service stopped");
}
