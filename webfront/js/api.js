// API 基础配置
const API_BASE_URL = 'http://47.114.74.62:8000';

// API 客户端类
class DemoChatAPI {
    constructor(baseUrl = API_BASE_URL) {
        this.baseUrl = baseUrl;
    }

    // 发送消息
    async sendMessage(to, text, fromId = 'user') {
        try {
            const response = await fetch(`${this.baseUrl}/chat/send`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ to, text, from_id: fromId }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('发送消息失败:', error);
            throw error;
        }
    }

    // 轮询消息
    async pollMessages(lastMessageId = null) {
        try {
            let url = `${this.baseUrl}/poll/messages?consumer=frontend`;
            if (lastMessageId) {
                url += `&last_message_id=${lastMessageId}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('轮询消息失败:', error);
            throw error;
        }
    }

    // Long Polling 消息
    async longPollMessages(lastMessageId = null, timeout = 30, userId = null) {
        try {
            let url = `${this.baseUrl}/poll/long?consumer=frontend&timeout=${timeout}`;
            if (lastMessageId) {
                url += `&last_message_id=${lastMessageId}`;
            }
            if (userId) {
                url += `&user_id=${encodeURIComponent(userId)}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Long Polling 失败:', error);
            throw error;
        }
    }

    // 确认消息
    async acknowledgeMessage(messageId) {
        try {
            const response = await fetch(`${this.baseUrl}/poll/ack`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message_id: messageId }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('确认消息失败:', error);
            throw error;
        }
    }

    // 获取队列统计
    async getStats() {
        try {
            const response = await fetch(`${this.baseUrl}/poll/stats`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('获取统计失败:', error);
            throw error;
        }
    }

    // 发送回复
    async sendReply(reply) {
        try {
            const response = await fetch(`${this.baseUrl}/poll/reply`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(reply),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('发送回复失败:', error);
            throw error;
        }
    }

    // 获取聊天历史
    async getHistory(limit = 20) {
        try {
            const response = await fetch(`${this.baseUrl}/chat/history?limit=${limit}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('获取历史失败:', error);
            throw error;
        }
    }

    // 健康检查
    async healthCheck() {
        try {
            const response = await fetch(`${this.baseUrl}/health`, {
                method: 'GET',
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('健康检查失败:', error);
            throw error;
        }
    }
}

// 创建全局 API 实例
const api = new DemoChatAPI();