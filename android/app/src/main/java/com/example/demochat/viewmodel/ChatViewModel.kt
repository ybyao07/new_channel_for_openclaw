package com.example.demochat.viewmodel

import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.demochat.api.DemoChatApi
import com.example.demochat.model.Message
import com.example.demochat.model.QueueStats
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class ChatViewModel : ViewModel() {
    
    private val api = DemoChatApi()
    
    private val _messages = MutableLiveData<List<Message>>(emptyList())
    val messages: LiveData<List<Message>> = _messages
    
    private val _connectionStatus = MutableLiveData<ConnectionStatus>()
    val connectionStatus: LiveData<ConnectionStatus> = _connectionStatus
    
    private val _queueStats = MutableLiveData<QueueStats?>()
    val queueStats: LiveData<QueueStats?> = _queueStats
    
    private val _isPolling = MutableLiveData<Boolean>(false)
    val isPolling: LiveData<Boolean> = _isPolling
    
    private val _sendStatus = MutableLiveData<SendStatus>()
    val sendStatus: LiveData<SendStatus> = _sendStatus
    
    private var pollingJob: Job? = null
    private var lastMessageId: String? = null
    private val messageMap = mutableMapOf<String, Message>()
    
    var userId: String = "user1"
    var recipientId: String = "openclaw-agent"
    
    var baseUrl: String
        get() = api.baseUrl
        set(value) {
            api.baseUrl = value
        }
    
    sealed class ConnectionStatus {
        object Connected : ConnectionStatus()
        object Disconnected : ConnectionStatus()
        object Connecting : ConnectionStatus()
        data class Error(val message: String) : ConnectionStatus()
    }
    
    sealed class SendStatus {
        object Idle : SendStatus()
        object Sending : SendStatus()
        object Success : SendStatus()
        data class Error(val message: String) : SendStatus()
    }
    
    fun testConnection() {
        viewModelScope.launch {
            _connectionStatus.value = ConnectionStatus.Connecting
            
            api.healthCheck().onSuccess {
                _connectionStatus.value = ConnectionStatus.Connected
            }.onFailure { e ->
                _connectionStatus.value = ConnectionStatus.Error(
                    e.message ?: "Unknown error"
                )
            }
        }
    }
    
    fun sendMessage(text: String) {
        if (text.isBlank()) return
        
        viewModelScope.launch {
            _sendStatus.value = SendStatus.Sending
            
            try {
                api.sendMessage(recipientId, text, userId).onSuccess { response ->
                    if (response.success && response.messageId != null) {
                        val message = Message(
                            id = response.messageId,
                            from = userId,
                            to = recipientId,
                            text = text,
                            timestamp = System.currentTimeMillis() / 1000
                        )
                        addMessage(message)
                        _sendStatus.value = SendStatus.Success
                    } else {
                        val errorMsg = response.error ?: "Failed to send message"
                        _sendStatus.value = SendStatus.Error(errorMsg)
                    }
                }.onFailure { e ->
                    _sendStatus.value = SendStatus.Error(
                        e.message ?: "Unknown error"
                    )
                }
            } catch (e: Exception) {
                _sendStatus.value = SendStatus.Error(
                    e.message ?: "Unknown error"
                )
            }
        }
    }
    
    fun startPolling() {
        if (pollingJob?.isActive == true) return
        
        pollingJob = viewModelScope.launch {
            _isPolling.value = true
            
            while (isActive) {
                try {
                    api.longPollMessages(lastMessageId, 30, userId).onSuccess { response ->
                        if (response.messages.isNotEmpty()) {
                            for (message in response.messages) {
                                addMessage(message)
                                lastMessageId = message.id
                                
                                api.acknowledgeMessage(message.id)
                            }
                        }
                    }.onFailure {
                        delay(5000)
                    }
                } catch (e: Exception) {
                    delay(5000)
                }
            }
        }
    }
    
    fun stopPolling() {
        pollingJob?.cancel()
        pollingJob = null
        _isPolling.value = false
    }
    
    fun refreshStats() {
        viewModelScope.launch {
            api.getStats().onSuccess { stats ->
                _queueStats.value = stats
            }.onFailure {
                _queueStats.value = null
            }
        }
    }
    
    fun clearMessages() {
        messageMap.clear()
        _messages.value = emptyList()
        lastMessageId = null
    }
    
    private fun addMessage(message: Message) {
        if (messageMap.containsKey(message.id)) return
        
        messageMap[message.id] = message
        _messages.value = messageMap.values.sortedBy { it.timestamp }
    }
    
    override fun onCleared() {
        super.onCleared()
        stopPolling()
    }
}
