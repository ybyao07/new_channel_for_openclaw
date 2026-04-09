export interface DemoChatMessage {
  id: string;
  text: string;
  senderId: string;
  timestamp: number;
  to?: string;
}

export interface DemoChatSendResult {
  id: string;
  success: boolean;
}

export interface PollMessage {
  id: string;
  from: string;
  to: string;
  text: string;
  timestamp: number;
}

export interface PollResponse {
  messages: PollMessage[];
  lastMessageId?: string;
}

export class DemoChatClient {
  private token: string;
  private baseUrl: string;
  private lastMessageId: string = "";
  private pollingInterval: NodeJS.Timeout | null = null;
  private onMessageCallback: ((message: PollMessage) => Promise<void>) | null = null;

  constructor(token: string, baseUrl: string = "http://localhost:8000") {
    this.token = token;
    this.baseUrl = baseUrl;
  }

  async sendMessage(to: string, text: string): Promise<DemoChatSendResult> {
    console.log(`[DemoChat] Sending message to ${to}: ${text}`);
    
    try {
      const response = await fetch(`${this.baseUrl}/chat/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify({
          to: to,
          text: text
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json() as { message_id?: string; success?: boolean };
      
      return {
        id: result.message_id || `msg-${Date.now()}`,
        success: result.success ?? true,
      };
    } catch (error) {
      console.error(`[DemoChat] Failed to send message:`, error);
      return {
        id: `msg-${Date.now()}`,
        success: false,
      };
    }
  }

  async sendDm(userId: string, text: string): Promise<DemoChatSendResult> {
    console.log(`[DemoChat] Sending DM to ${userId}: ${text}`);
    return this.sendMessage(userId, text);
  }

  async sendFile(to: string, filePath: string): Promise<DemoChatSendResult> {
    console.log(`[DemoChat] Sending file to ${to}: ${filePath}`);
    
    try {
      const response = await fetch(`${this.baseUrl}/chat/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify({
          to: to,
          text: `[File] ${filePath}`,
          type: 'file'
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json() as { message_id?: string; success?: boolean };
      
      return {
        id: result.message_id || `file-${Date.now()}`,
        success: result.success ?? true,
      };
    } catch (error) {
      console.error(`[DemoChat] Failed to send file:`, error);
      return {
        id: `file-${Date.now()}`,
        success: false,
      };
    }
  }

  async getUserInfo(userId: string): Promise<{ id: string; name: string } | null> {
    console.log(`[DemoChat] Getting user info for ${userId}`);
    return {
      id: userId,
      name: `User-${userId}`,
    };
  }

  setMessageCallback(callback: (message: PollMessage) => Promise<void>) {
    this.onMessageCallback = callback;
  }

  async pollMessages(): Promise<PollResponse> {
    try {
      const url = new URL(`${this.baseUrl}/poll/messages`);
      url.searchParams.append('consumer', 'channel');
      if (this.lastMessageId) {
        url.searchParams.append('last_message_id', this.lastMessageId);
      }

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json() as PollResponse;
      
      if (data.messages && data.messages.length > 0) {
        this.lastMessageId = data.messages[data.messages.length - 1].id;
      }

      return data;
    } catch (error) {
      console.error(`[DemoChat] Polling failed:`, error);
      return { messages: [] };
    }
  }

  async acknowledgeMessage(messageId: string): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/poll/ack`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify({ message_id: messageId })
      });
    } catch (error) {
      console.error(`[DemoChat] Failed to acknowledge message:`, error);
    }
  }

  async sendReply(reply: { from: string; to: string; text: string }): Promise<void> {
    try {
      console.log(`[DemoChat] Sending reply to ${reply.to}: ${reply.text}`);
      
      const response = await fetch(`${this.baseUrl}/poll/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify(reply)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log(`[DemoChat] Reply sent successfully:`, result);
    } catch (error) {
      console.error(`[DemoChat] Failed to send reply:`, error);
    }
  }

  startPolling(intervalMs: number = 1000) {
    if (this.pollingInterval) {
      return;
    }

    console.log(`[DemoChat] Starting Long polling (interval: ${intervalMs}ms)`);
    
    this.pollingInterval = setInterval(async () => {
      try {
        const response = await this.pollMessages();
        
        if (response.messages && response.messages.length > 0) {
          for (const message of response.messages) {
            if (this.onMessageCallback) {
              await this.onMessageCallback(message);
            }
            await this.acknowledgeMessage(message.id);
          }
        }
      } catch (error) {
        console.error(`[DemoChat] Polling error:`, error);
      }
    }, intervalMs);
  }

  stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
      console.log(`[DemoChat] Stopped Long polling`);
    }
  }
}

export const createDemoChatClient = (token: string, baseUrl?: string): DemoChatClient => {
  return new DemoChatClient(token, baseUrl);
};
