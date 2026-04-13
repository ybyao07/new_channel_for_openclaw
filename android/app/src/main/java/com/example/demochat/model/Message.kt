package com.example.demochat.model

import com.google.gson.annotations.SerializedName

data class Message(
    @SerializedName("id")
    val id: String,
    
    @SerializedName("from")
    val from: String,
    
    @SerializedName("to")
    val to: String,
    
    @SerializedName("text")
    val text: String,
    
    @SerializedName("timestamp")
    val timestamp: Long
) {
    fun isUserMessage(): Boolean {
        return from != "openclaw-agent" && from != "assistant"
    }
    
    fun isAccessDenied(): Boolean {
        return !isUserMessage() && (
            text.contains("访问受限") ||
            text.contains("⛔") ||
            text.contains("Access denied") ||
            text.contains("请联系管理员")
        )
    }
}

data class SendMessageRequest(
    @SerializedName("to")
    val to: String,
    
    @SerializedName("text")
    val text: String,
    
    @SerializedName("from_id")
    val fromId: String
)

data class SendMessageResponse(
    @SerializedName("success")
    val success: Boolean,
    
    @SerializedName("message_id")
    val messageId: String?,
    
    @SerializedName("response")
    val response: Any?,
    
    @SerializedName("error")
    val error: String?
)

data class LongPollResponse(
    @SerializedName("messages")
    val messages: List<Message>,
    
    @SerializedName("last_message_id")
    val lastMessageId: String?,
    
    @SerializedName("timeout")
    val timeout: Boolean
)

data class AcknowledgeRequest(
    @SerializedName("message_id")
    val messageId: String
)

data class AcknowledgeResponse(
    @SerializedName("success")
    val success: Boolean,
    
    @SerializedName("message_id")
    val messageId: String?,
    
    @SerializedName("removed_count")
    val removedCount: Int?,
    
    @SerializedName("message")
    val message: String?
)

data class QueueStats(
    @SerializedName("total_queues")
    val totalQueues: Int,
    
    @SerializedName("queues")
    val queues: Map<String, QueueInfo>
)

data class QueueInfo(
    @SerializedName("message_count")
    val messageCount: Int,
    
    @SerializedName("oldest_message")
    val oldestMessage: String?,
    
    @SerializedName("newest_message")
    val newestMessage: String?
)

data class QueuesDetailResponse(
    @SerializedName("total_queues")
    val totalQueues: Int,
    
    @SerializedName("queues")
    val queues: Map<String, QueueDetailInfo>
)

data class QueueDetailInfo(
    @SerializedName("message_count")
    val messageCount: Int,
    
    @SerializedName("messages")
    val messages: List<Message>
)

data class HealthCheckResponse(
    @SerializedName("status")
    val status: String,
    
    @SerializedName("openclaw_connected")
    val openclawConnected: Boolean
)
