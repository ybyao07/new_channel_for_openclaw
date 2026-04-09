// 应用状态
const state = {
    messages: [],
    lastMessageId: null,
    pollingTimer: null,
    isConnected: false,
};

// DOM 元素
const elements = {
    messagesContainer: document.getElementById('messagesContainer'),
    messageInput: document.getElementById('messageInput'),
    sendBtn: document.getElementById('sendBtn'),
    userIdInput: document.getElementById('userIdInput'),
    recipientInput: document.getElementById('recipientInput'),
    pollingInterval: document.getElementById('pollingInterval'),
    autoPolling: document.getElementById('autoPolling'),
    queueStats: document.getElementById('queueStats'),
    connectionStatus: document.getElementById('connectionStatus'),
    lastUpdate: document.getElementById('lastUpdate'),
    messageCount: document.getElementById('messageCount'),
    pollingStatus: document.getElementById('pollingStatus'),
    charCount: document.getElementById('charCount'),
    notification: document.getElementById('notification'),
};

// 初始化应用
async function init() {
    console.log('🚀 初始化 Demo Chat 应用...');
    
    // 绑定事件
    bindEvents();
    
    // 测试连接
    await testConnection();
    
    // 刷新队列状态
    await refreshStats();
    
    // 启动自动轮询
    if (elements.autoPolling.checked) {
        startPolling();
    }
    
    console.log('✅ 应用初始化完成');
}

// 绑定事件
function bindEvents() {
    // 输入框字数统计
    elements.messageInput.addEventListener('input', () => {
        const length = elements.messageInput.value.length;
        elements.charCount.textContent = `${length} / 1000`;
        
        if (length > 1000) {
            elements.charCount.style.color = 'var(--error-color)';
        } else {
            elements.charCount.style.color = 'var(--text-secondary)';
        }
    });
    
    // 自动轮询开关
    elements.autoPolling.addEventListener('change', () => {
        if (elements.autoPolling.checked) {
            startPolling();
            showNotification('自动轮询已启动', 'success');
        } else {
            stopPolling();
            showNotification('自动轮询已停止', 'warning');
        }
    });
    
    // 轮询间隔变化
    elements.pollingInterval.addEventListener('change', () => {
        if (elements.autoPolling.checked) {
            stopPolling();
            startPolling();
        }
    });
}

// 发送消息
async function sendMessage() {
    const text = elements.messageInput.value.trim();
    const to = elements.recipientInput.value.trim();
    const fromId = elements.userIdInput.value.trim() || 'user';
    
    if (!text) {
        showNotification('请输入消息内容', 'warning');
        return;
    }
    
    if (!to) {
        showNotification('请输入接收者', 'warning');
        return;
    }
    
    try {
        elements.sendBtn.disabled = true;
        elements.sendBtn.textContent = '发送中...';
        
        const result = await api.sendMessage(to, text, fromId);
        
        if (result.success) {
            // 添加用户消息到界面
            addMessage({
                id: result.message_id,
                from: fromId,
                to: to,
                text: text,
                timestamp: Date.now(),
            });
            
            // 清空输入框
            elements.messageInput.value = '';
            elements.charCount.textContent = '0 / 1000';
            
            showNotification('消息发送成功，等待 OpenClaw 回复...', 'success');
        } else {
            showNotification('消息发送失败: ' + (result.error || '未知错误'), 'error');
        }
    } catch (error) {
        showNotification('发送失败: ' + error.message, 'error');
    } finally {
        elements.sendBtn.disabled = false;
        elements.sendBtn.textContent = '发送 ➤';
    }
}

// 处理键盘事件
function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

// 添加消息到界面
function addMessage(message) {
    if (state.messages.find(m => m.id === message.id)) {
        return;
    }
    
    state.messages.push(message);
    
    const emptyState = elements.messagesContainer.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }
    
    const isUserMessage = message.from !== 'openclaw' && message.from !== 'assistant';
    const isAccessDenied = !isUserMessage && (
        message.text.includes('访问受限') || 
        message.text.includes('⛔') ||
        message.text.includes('Access denied') ||
        message.text.includes('请联系管理员')
    );
    
    let messageClass = isUserMessage ? 'user' : 'assistant';
    if (isAccessDenied) {
        messageClass += ' access-denied';
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${messageClass}`;
    messageDiv.id = `message-${message.id}`;
    
    const avatar = isUserMessage ? '👤' : (isAccessDenied ? '🚫' : '🤖');
    const sender = isUserMessage ? message.from : (isAccessDenied ? '系统提示' : 'OpenClaw');
    const time = formatTime(message.timestamp);
    
    let messageText;
    if (isUserMessage) {
        messageText = escapeHtml(message.text);
    } else if (isAccessDenied) {
        messageText = `<div class="access-denied-content">
            <div class="access-denied-icon">⛔</div>
            <div class="access-denied-message">
                <strong>访问被拒绝</strong>
                <p>您的用户ID不在允许列表中，无法使用此服务。</p>
                <p class="user-id-info">当前用户ID: <code>${escapeHtml(message.to)}</code></p>
                <p class="contact-admin">请联系管理员将您的用户ID添加到允许列表中。</p>
            </div>
        </div>`;
    } else {
        if (typeof marked !== 'undefined') {
            marked.setOptions({
                highlight: function(code, lang) {
                    if (typeof hljs !== 'undefined' && lang && hljs.getLanguage(lang)) {
                        try {
                            return hljs.highlight(code, { language: lang }).value;
                        } catch (e) {}
                    }
                    return code;
                },
                breaks: true,
                gfm: true
            });
            messageText = marked.parse(message.text);
        } else {
            messageText = escapeHtml(message.text).replace(/\n/g, '<br>');
        }
    }
    
    messageDiv.innerHTML = `
        <div class="message-avatar">${avatar}</div>
        <div class="message-content">
            <div class="message-header">
                <span class="message-sender">${sender}</span>
                <span class="message-time">${time}</span>
            </div>
            <div class="message-text ${isUserMessage ? '' : 'markdown-body'}">${messageText}</div>
            <div class="message-id">ID: ${message.id}</div>
        </div>
    `;
    
    elements.messagesContainer.appendChild(messageDiv);
    
    if (!isUserMessage && !isAccessDenied && typeof hljs !== 'undefined') {
        messageDiv.querySelectorAll('pre code').forEach((block) => {
            hljs.highlightElement(block);
        });
    }
    
    if (isAccessDenied) {
        showNotification('⛔ 访问被拒绝：您的用户ID不在允许列表中', 'error');
    }
    
    scrollToBottom();
    
    elements.messageCount.textContent = `消息数: ${state.messages.length}`;
}

// 启动轮询
// 启动 Long Polling
async function startLongPolling() {
    if (state.pollingTimer) {
        return;
    }
    
    state.pollingTimer = true; // 标记为运行中
    updatePollingStatus('运行中');
    console.log('🔄 启动 Long Polling');
    
    while (state.pollingTimer) {
        try {
            const userId = elements.userIdInput.value.trim() || 'user';
            const response = await api.longPollMessages(state.lastMessageId, 30, userId);
            
            if (response.messages && response.messages.length > 0) {
                for (const message of response.messages) {
                    addMessage(message);
                    state.lastMessageId = message.id;
                    
                    // 确认消息
                    await api.acknowledgeMessage(message.id);
                    
                    // 如果收到 OpenClaw 的回复，显示通知
                    if (message.from !== 'user') {
                        showNotification('收到 OpenClaw 回复！', 'success');
                    }
                }
            }
            
            updateLastUpdate();
            updatePollingStatus('运行中');
        } catch (error) {
            console.error('Long Polling 失败:', error);
            updatePollingStatus('错误');
            
            // 等待 30 秒后重试
            await new Promise(resolve => setTimeout(resolve, 30000));
        }
    }
    
    console.log('⏹️ Long Polling 已停止');
}

// 启动轮询（兼容旧版本）
function startPolling() {
    startLongPolling();
}

// 停止轮询
function stopPolling() {
    state.pollingTimer = null;
    updatePollingStatus('已停止');
    console.log('⏹️ 停止轮询');
}

// 刷新统计
async function refreshStats() {
    try {
        const stats = await api.getStats();
        
        let html = '';
        html += `<p><span class="label">总队列数:</span> <span class="value">${stats.total_queues}</span></p>`;
        
        if (stats.queues && Object.keys(stats.queues).length > 0) {
            for (const [userId, queueInfo] of Object.entries(stats.queues)) {
                html += `<p><span class="label">${userId}:</span> <span class="value">${queueInfo.message_count} 条</span></p>`;
            }
        } else {
            html += `<p style="color: var(--text-secondary);">暂无队列</p>`;
        }
        
        elements.queueStats.innerHTML = html;
    } catch (error) {
        elements.queueStats.innerHTML = `<p style="color: var(--error-color);">加载失败</p>`;
    }
}

// 测试连接
async function testConnection() {
    try {
        await api.healthCheck();
        setConnectionStatus(true);
        showNotification('连接成功', 'success');
    } catch (error) {
        setConnectionStatus(false);
        showNotification('连接失败: ' + error.message, 'error');
    }
}

// 设置连接状态
function setConnectionStatus(connected) {
    state.isConnected = connected;
    const statusDot = elements.connectionStatus.querySelector('.status-dot');
    const statusText = elements.connectionStatus.querySelector('.status-text');
    
    if (connected) {
        statusDot.className = 'status-dot connected';
        statusText.textContent = '已连接';
    } else {
        statusDot.className = 'status-dot error';
        statusText.textContent = '未连接';
    }
}

// 清空消息
function clearMessages() {
    if (confirm('确定要清空所有消息吗？')) {
        elements.messagesContainer.innerHTML = `
            <div class="empty-state">
                <p>💬 暂无消息</p>
                <p class="hint">发送一条消息开始对话吧！</p>
            </div>
        `;
        state.messages = [];
        elements.messageCount.textContent = '消息数: 0';
        showNotification('消息已清空', 'success');
    }
}

// 更新最后更新时间
function updateLastUpdate() {
    const now = new Date();
    const time = now.toLocaleTimeString('zh-CN');
    elements.lastUpdate.textContent = `最后更新: ${time}`;
}

// 更新消息计数
function updateMessageCount() {
    elements.messageCount.textContent = `消息数: ${state.messages.length}`;
}

// 更新轮询状态
function updatePollingStatus(status) {
    elements.pollingStatus.textContent = `轮询: ${status}`;
}

// 滚动到底部
function scrollToBottom() {
    elements.messagesContainer.scrollTop = elements.messagesContainer.scrollHeight;
}

// 显示通知
function showNotification(message, type = 'success') {
    elements.notification.textContent = message;
    elements.notification.className = `notification ${type} show`;
    
    setTimeout(() => {
        elements.notification.classList.remove('show');
    }, 3000);
}

// 格式化时间
function formatTime(timestamp) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

// HTML 转义
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', init);

// 页面卸载时清理
window.addEventListener('beforeunload', () => {
    stopPolling();
});