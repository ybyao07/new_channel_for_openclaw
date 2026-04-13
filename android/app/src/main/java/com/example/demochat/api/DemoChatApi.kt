package com.example.demochat.api

import com.example.demochat.model.*
import com.google.gson.Gson
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.*
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.util.concurrent.TimeUnit

class DemoChatApi {
    
    var baseUrl: String = "http://47.114.74.62:8000"
        set(value) {
            field = value.trimEnd('/')
        }
    
    private val client = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(35, TimeUnit.SECONDS)
        .writeTimeout(10, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()
    
    private val gson = Gson()
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()
    
    suspend fun sendMessage(to: String, text: String, fromId: String): Result<SendMessageResponse> {
        return withContext(Dispatchers.IO) {
            try {
                val request = SendMessageRequest(to, text, fromId)
                val json = gson.toJson(request)
                val body = json.toRequestBody(jsonMediaType)
                
                val httpRequest = Request.Builder()
                    .url("$baseUrl/chat/send")
                    .post(body)
                    .build()
                
                client.newCall(httpRequest).execute().use { response ->
                    if (!response.isSuccessful) {
                        return@withContext Result.failure(
                            Exception("HTTP错误: ${response.code} ${response.message}")
                        )
                    }
                    
                    val responseBody = response.body?.string()
                        ?: return@withContext Result.failure(Exception("响应体为空"))
                    
                    try {
                        val result = gson.fromJson(responseBody, SendMessageResponse::class.java)
                            ?: return@withContext Result.failure(Exception("解析响应失败"))
                        Result.success(result)
                    } catch (e: Exception) {
                        Result.failure(Exception("解析响应失败: ${e.message}"))
                    }
                }
            } catch (e: SocketTimeoutException) {
                Result.failure(Exception("连接超时，请检查网络"))
            } catch (e: UnknownHostException) {
                Result.failure(Exception("无法连接到服务器，请检查网络或服务器地址"))
            } catch (e: IOException) {
                Result.failure(Exception("网络错误: ${e.message}"))
            } catch (e: Exception) {
                Result.failure(Exception("发送失败: ${e.message}"))
            }
        }
    }
    
    suspend fun longPollMessages(
        lastMessageId: String? = null,
        timeout: Int = 30,
        userId: String? = null
    ): Result<LongPollResponse> {
        return withContext(Dispatchers.IO) {
            try {
                val urlBuilder = "$baseUrl/poll/long".toHttpUrlOrNull()?.newBuilder()
                    ?: return@withContext Result.failure(Exception("无效的URL"))
                
                urlBuilder.addQueryParameter("consumer", "frontend")
                urlBuilder.addQueryParameter("timeout", timeout.toString())
                
                lastMessageId?.let { urlBuilder.addQueryParameter("last_message_id", it) }
                userId?.let { urlBuilder.addQueryParameter("user_id", it) }
                
                val httpRequest = Request.Builder()
                    .url(urlBuilder.build())
                    .get()
                    .build()
                
                client.newCall(httpRequest).execute().use { response ->
                    if (!response.isSuccessful) {
                        return@withContext Result.failure(
                            Exception("HTTP错误: ${response.code} ${response.message}")
                        )
                    }
                    
                    val responseBody = response.body?.string()
                        ?: return@withContext Result.failure(Exception("响应体为空"))
                    
                    try {
                        val result = gson.fromJson(responseBody, LongPollResponse::class.java)
                            ?: return@withContext Result.failure(Exception("解析响应失败"))
                        Result.success(result)
                    } catch (e: Exception) {
                        Result.failure(Exception("解析响应失败: ${e.message}"))
                    }
                }
            } catch (e: SocketTimeoutException) {
                Result.success(LongPollResponse(emptyList(), null, true))
            } catch (e: UnknownHostException) {
                Result.failure(Exception("无法连接到服务器"))
            } catch (e: IOException) {
                Result.failure(Exception("网络错误: ${e.message}"))
            } catch (e: Exception) {
                Result.failure(Exception("轮询失败: ${e.message}"))
            }
        }
    }
    
    suspend fun acknowledgeMessage(messageId: String): Result<AcknowledgeResponse> {
        return withContext(Dispatchers.IO) {
            try {
                val request = AcknowledgeRequest(messageId)
                val json = gson.toJson(request)
                val body = json.toRequestBody(jsonMediaType)
                
                val httpRequest = Request.Builder()
                    .url("$baseUrl/poll/ack")
                    .post(body)
                    .build()
                
                client.newCall(httpRequest).execute().use { response ->
                    if (!response.isSuccessful) {
                        return@withContext Result.failure(
                            Exception("HTTP错误: ${response.code} ${response.message}")
                        )
                    }
                    
                    val responseBody = response.body?.string()
                        ?: return@withContext Result.failure(Exception("响应体为空"))
                    
                    try {
                        val result = gson.fromJson(responseBody, AcknowledgeResponse::class.java)
                            ?: return@withContext Result.failure(Exception("解析响应失败"))
                        Result.success(result)
                    } catch (e: Exception) {
                        Result.failure(Exception("解析响应失败: ${e.message}"))
                    }
                }
            } catch (e: SocketTimeoutException) {
                Result.failure(Exception("连接超时"))
            } catch (e: UnknownHostException) {
                Result.failure(Exception("无法连接到服务器"))
            } catch (e: IOException) {
                Result.failure(Exception("网络错误: ${e.message}"))
            } catch (e: Exception) {
                Result.failure(Exception("确认失败: ${e.message}"))
            }
        }
    }
    
    suspend fun getStats(): Result<QueueStats> {
        return withContext(Dispatchers.IO) {
            try {
                val httpRequest = Request.Builder()
                    .url("$baseUrl/poll/stats")
                    .get()
                    .build()
                
                client.newCall(httpRequest).execute().use { response ->
                    if (!response.isSuccessful) {
                        return@withContext Result.failure(
                            Exception("HTTP错误: ${response.code} ${response.message}")
                        )
                    }
                    
                    val responseBody = response.body?.string()
                        ?: return@withContext Result.failure(Exception("响应体为空"))
                    
                    try {
                        val result = gson.fromJson(responseBody, QueueStats::class.java)
                            ?: return@withContext Result.failure(Exception("解析响应失败"))
                        Result.success(result)
                    } catch (e: Exception) {
                        Result.failure(Exception("解析响应失败: ${e.message}"))
                    }
                }
            } catch (e: SocketTimeoutException) {
                Result.failure(Exception("连接超时"))
            } catch (e: UnknownHostException) {
                Result.failure(Exception("无法连接到服务器"))
            } catch (e: IOException) {
                Result.failure(Exception("网络错误: ${e.message}"))
            } catch (e: Exception) {
                Result.failure(Exception("获取统计失败: ${e.message}"))
            }
        }
    }
    
    suspend fun getQueuesDetail(): Result<QueuesDetailResponse> {
        return withContext(Dispatchers.IO) {
            try {
                val httpRequest = Request.Builder()
                    .url("$baseUrl/poll/queues")
                    .get()
                    .build()
                
                client.newCall(httpRequest).execute().use { response ->
                    if (!response.isSuccessful) {
                        return@withContext Result.failure(
                            Exception("HTTP错误: ${response.code} ${response.message}")
                        )
                    }
                    
                    val responseBody = response.body?.string()
                        ?: return@withContext Result.failure(Exception("响应体为空"))
                    
                    try {
                        val result = gson.fromJson(responseBody, QueuesDetailResponse::class.java)
                            ?: return@withContext Result.failure(Exception("解析响应失败"))
                        Result.success(result)
                    } catch (e: Exception) {
                        Result.failure(Exception("解析响应失败: ${e.message}"))
                    }
                }
            } catch (e: SocketTimeoutException) {
                Result.failure(Exception("连接超时"))
            } catch (e: UnknownHostException) {
                Result.failure(Exception("无法连接到服务器"))
            } catch (e: IOException) {
                Result.failure(Exception("网络错误: ${e.message}"))
            } catch (e: Exception) {
                Result.failure(Exception("获取队列详情失败: ${e.message}"))
            }
        }
    }
    
    suspend fun healthCheck(): Result<HealthCheckResponse> {
        return withContext(Dispatchers.IO) {
            try {
                val httpRequest = Request.Builder()
                    .url("$baseUrl/health")
                    .get()
                    .build()
                
                client.newCall(httpRequest).execute().use { response ->
                    if (!response.isSuccessful) {
                        return@withContext Result.failure(
                            Exception("HTTP错误: ${response.code} ${response.message}")
                        )
                    }
                    
                    val responseBody = response.body?.string()
                        ?: return@withContext Result.failure(Exception("响应体为空"))
                    
                    try {
                        val result = gson.fromJson(responseBody, HealthCheckResponse::class.java)
                            ?: return@withContext Result.failure(Exception("解析响应失败"))
                        Result.success(result)
                    } catch (e: Exception) {
                        Result.failure(Exception("解析响应失败: ${e.message}"))
                    }
                }
            } catch (e: SocketTimeoutException) {
                Result.failure(Exception("连接超时"))
            } catch (e: UnknownHostException) {
                Result.failure(Exception("无法连接到服务器"))
            } catch (e: IOException) {
                Result.failure(Exception("网络错误: ${e.message}"))
            } catch (e: Exception) {
                Result.failure(Exception("健康检查失败: ${e.message}"))
            }
        }
    }
}
