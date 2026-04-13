package com.example.demochat.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.lifecycle.ViewModelProvider
import androidx.recyclerview.widget.LinearLayoutManager
import com.example.demochat.databinding.ActivityMainBinding
import com.example.demochat.service.PollingService
import com.example.demochat.viewmodel.ChatViewModel
import com.google.android.material.dialog.MaterialAlertDialogBuilder

class MainActivity : AppCompatActivity() {
    
    private lateinit var binding: ActivityMainBinding
    private lateinit var viewModel: ChatViewModel
    private lateinit var messageAdapter: MessageAdapter
    
    companion object {
        private const val PERMISSION_REQUEST_CODE = 1001
    }
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        
        viewModel = ViewModelProvider(this)[ChatViewModel::class.java]
        
        setupRecyclerView()
        setupObservers()
        setupListeners()
        checkPermissions()
        
        viewModel.testConnection()
        viewModel.refreshStats()
    }
    
    private fun setupRecyclerView() {
        messageAdapter = MessageAdapter()
        binding.recyclerMessages.apply {
            layoutManager = LinearLayoutManager(this@MainActivity).apply {
                stackFromEnd = true
            }
            adapter = messageAdapter
        }
    }
    
    private fun setupObservers() {
        viewModel.messages.observe(this) { messages ->
            messageAdapter.submitList(messages)
            binding.recyclerMessages.scrollToPosition(messages.size - 1)
            binding.textMessageCount.text = "会话: ${messages.size}"
        }
        
        viewModel.connectionStatus.observe(this) { status ->
            when (status) {
                is ChatViewModel.ConnectionStatus.Connected -> {
                    binding.textConnectionStatus.text = "已连接"
                    binding.viewStatusDot.setBackgroundResource(
                        android.R.color.holo_green_dark
                    )
                }
                is ChatViewModel.ConnectionStatus.Disconnected -> {
                    binding.textConnectionStatus.text = "未连接"
                    binding.viewStatusDot.setBackgroundResource(
                        android.R.color.darker_gray
                    )
                }
                is ChatViewModel.ConnectionStatus.Connecting -> {
                    binding.textConnectionStatus.text = "连接中..."
                    binding.viewStatusDot.setBackgroundResource(
                        android.R.color.holo_orange_dark
                    )
                }
                is ChatViewModel.ConnectionStatus.Error -> {
                    binding.textConnectionStatus.text = "连接错误"
                    binding.viewStatusDot.setBackgroundResource(
                        android.R.color.holo_red_dark
                    )
                    Toast.makeText(this, status.message, Toast.LENGTH_SHORT).show()
                }
            }
        }
        
        viewModel.isPolling.observe(this) { isPolling ->
            binding.switchAutoPolling.isChecked = isPolling
            binding.textPollingStatus.text = if (isPolling) "轮询: 运行中" else "轮询: 已停止"
        }
        
        viewModel.sendStatus.observe(this) { status ->
            when (status) {
                is ChatViewModel.SendStatus.Idle -> {
                    binding.btnSend.isEnabled = true
                    binding.btnSend.text = "发送"
                }
                is ChatViewModel.SendStatus.Sending -> {
                    binding.btnSend.isEnabled = false
                    binding.btnSend.text = "发送中..."
                }
                is ChatViewModel.SendStatus.Success -> {
                    binding.btnSend.isEnabled = true
                    binding.btnSend.text = "发送"
                    binding.editMessage.text?.clear()
                    Toast.makeText(this, "消息发送成功", Toast.LENGTH_SHORT).show()
                }
                is ChatViewModel.SendStatus.Error -> {
                    binding.btnSend.isEnabled = true
                    binding.btnSend.text = "发送"
                    Toast.makeText(this, status.message, Toast.LENGTH_SHORT).show()
                }
            }
        }
        
        viewModel.queueStats.observe(this) { stats ->
            if (stats != null) {
                val totalMessages = stats.queues.values.sumOf { it.messageCount }
                binding.textQueueStats.text = "队列: ${stats.totalQueues} | 消息: $totalMessages"
            } else {
                binding.textQueueStats.text = "加载失败"
            }
        }
    }
    
    private fun setupListeners() {
        binding.textQueueStats.setOnClickListener {
            val intent = Intent(this, QueueDetailActivity::class.java)
            intent.putExtra("baseUrl", viewModel.baseUrl)
            startActivity(intent)
        }
        
        binding.btnSend.setOnClickListener {
            val text = binding.editMessage.text.toString().trim()
            if (text.isNotEmpty()) {
                viewModel.sendMessage(text)
            } else {
                Toast.makeText(this, "请输入消息内容", Toast.LENGTH_SHORT).show()
            }
        }
        
        binding.switchAutoPolling.setOnCheckedChangeListener { _, isChecked ->
            if (isChecked) {
                viewModel.startPolling()
                PollingService.start(this)
                Toast.makeText(this, "自动轮询已启动", Toast.LENGTH_SHORT).show()
            } else {
                viewModel.stopPolling()
                PollingService.stop(this)
                Toast.makeText(this, "自动轮询已停止", Toast.LENGTH_SHORT).show()
            }
        }
        
        binding.btnSettings.setOnClickListener {
            showSettingsDialog()
        }
        
        binding.btnClear.setOnClickListener {
            showClearMessagesDialog()
        }
        
        binding.btnRefresh.setOnClickListener {
            viewModel.refreshStats()
            Toast.makeText(this, "已刷新", Toast.LENGTH_SHORT).show()
        }
        
        binding.btnTestConnection.setOnClickListener {
            viewModel.testConnection()
        }
    }
    
    private fun showSettingsDialog() {
        val dialogView = layoutInflater.inflate(
            com.example.demochat.R.layout.dialog_settings,
            null
        )
        
        val editBaseUrl = dialogView.findViewById<android.widget.EditText>(
            com.example.demochat.R.id.editBaseUrl
        )
        val editUserId = dialogView.findViewById<android.widget.EditText>(
            com.example.demochat.R.id.editUserId
        )
        val editRecipientId = dialogView.findViewById<android.widget.EditText>(
            com.example.demochat.R.id.editRecipientId
        )
        
        editBaseUrl.setText(viewModel.baseUrl)
        editUserId.setText(viewModel.userId)
        editRecipientId.setText(viewModel.recipientId)
        
        MaterialAlertDialogBuilder(this)
            .setTitle("设置")
            .setView(dialogView)
            .setPositiveButton("保存") { _, _ ->
                val newBaseUrl = editBaseUrl.text.toString().trim()
                val newUserId = editUserId.text.toString().trim()
                val newRecipientId = editRecipientId.text.toString().trim()
                
                if (newBaseUrl.isNotEmpty()) {
                    viewModel.baseUrl = newBaseUrl
                }
                if (newUserId.isNotEmpty()) {
                    viewModel.userId = newUserId
                }
                if (newRecipientId.isNotEmpty()) {
                    viewModel.recipientId = newRecipientId
                }
                
                Toast.makeText(this, "设置已保存", Toast.LENGTH_SHORT).show()
            }
            .setNegativeButton("取消", null)
            .show()
    }
    
    private fun showClearMessagesDialog() {
        MaterialAlertDialogBuilder(this)
            .setTitle("清空消息")
            .setMessage("确定要清空所有消息吗？")
            .setPositiveButton("确定") { _, _ ->
                viewModel.clearMessages()
                Toast.makeText(this, "消息已清空", Toast.LENGTH_SHORT).show()
            }
            .setNegativeButton("取消", null)
            .show()
    }
    
    private fun checkPermissions() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(
                    this,
                    Manifest.permission.POST_NOTIFICATIONS
                ) != PackageManager.PERMISSION_GRANTED
            ) {
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                    PERMISSION_REQUEST_CODE
                )
            }
        }
    }
    
    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == PERMISSION_REQUEST_CODE) {
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                Toast.makeText(this, "通知权限已授予", Toast.LENGTH_SHORT).show()
            } else {
                Toast.makeText(this, "通知权限被拒绝，后台服务可能无法正常显示", Toast.LENGTH_LONG).show()
            }
        }
    }
    
    override fun onDestroy() {
        super.onDestroy()
        if (viewModel.isPolling.value == true) {
            PollingService.start(this)
        }
    }
}
