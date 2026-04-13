package com.example.demochat.ui

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.example.demochat.R
import com.example.demochat.api.DemoChatApi
import com.example.demochat.databinding.ActivityQueueDetailBinding
import com.example.demochat.model.Message
import com.example.demochat.model.QueueDetailInfo
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class QueueDetailActivity : AppCompatActivity() {
    
    private lateinit var binding: ActivityQueueDetailBinding
    private val api = DemoChatApi()
    private val timeFormat = SimpleDateFormat("HH:mm:ss", Locale.getDefault())
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityQueueDetailBinding.inflate(layoutInflater)
        setContentView(binding.root)
        
        val baseUrl = intent.getStringExtra("baseUrl") ?: "http://47.114.74.62:8000"
        api.baseUrl = baseUrl
        
        binding.toolbar.setNavigationOnClickListener {
            finish()
        }
        
        loadQueues()
    }
    
    private fun loadQueues() {
        binding.progressBar.visibility = View.VISIBLE
        binding.textEmpty.visibility = View.GONE
        
        lifecycleScope.launch {
            api.getQueuesDetail().onSuccess { response ->
                binding.progressBar.visibility = View.GONE
                
                binding.textTotalQueues.text = "总队列数: ${response.totalQueues}"
                
                if (response.queues.isEmpty()) {
                    binding.textEmpty.visibility = View.VISIBLE
                    binding.recyclerQueues.visibility = View.GONE
                } else {
                    binding.recyclerQueues.visibility = View.VISIBLE
                    binding.recyclerQueues.layoutManager = LinearLayoutManager(this@QueueDetailActivity)
                    binding.recyclerQueues.adapter = QueueAdapter(response.queues)
                }
            }.onFailure { e ->
                binding.progressBar.visibility = View.GONE
                binding.textEmpty.text = "加载失败: ${e.message}"
                binding.textEmpty.visibility = View.VISIBLE
            }
        }
    }
    
    inner class QueueAdapter(
        private val queues: Map<String, QueueDetailInfo>
    ) : RecyclerView.Adapter<QueueAdapter.QueueViewHolder>() {
        
        private val queueList = queues.entries.toList()
        private val expandedPositions = mutableSetOf<Int>()
        
        override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): QueueViewHolder {
            val view = LayoutInflater.from(parent.context)
                .inflate(R.layout.item_queue, parent, false)
            return QueueViewHolder(view)
        }
        
        override fun onBindViewHolder(holder: QueueViewHolder, position: Int) {
            val (queueName, queueInfo) = queueList[position]
            holder.bind(queueName, queueInfo, position)
        }
        
        override fun getItemCount(): Int = queueList.size
        
        inner class QueueViewHolder(itemView: View) : RecyclerView.ViewHolder(itemView) {
            private val textQueueName: TextView = itemView.findViewById(R.id.textQueueName)
            private val textMessageCount: TextView = itemView.findViewById(R.id.textMessageCount)
            private val imageExpand: ImageView = itemView.findViewById(R.id.imageExpand)
            private val layoutMessages: LinearLayout = itemView.findViewById(R.id.layoutMessages)
            
            fun bind(queueName: String, queueInfo: QueueDetailInfo, position: Int) {
                textQueueName.text = queueName
                textMessageCount.text = "${queueInfo.messageCount} 条消息"
                
                val isExpanded = expandedPositions.contains(position)
                updateExpandState(isExpanded)
                
                layoutMessages.removeAllViews()
                if (queueInfo.messages.isNotEmpty()) {
                    for (message in queueInfo.messages) {
                        val messageView = createMessageView(message)
                        layoutMessages.addView(messageView)
                    }
                } else {
                    val emptyView = TextView(itemView.context).apply {
                        text = "队列为空"
                        setTextColor(resources.getColor(android.R.color.darker_gray, null))
                        textSize = 14f
                        setPadding(16, 16, 16, 16)
                    }
                    layoutMessages.addView(emptyView)
                }
                
                itemView.setOnClickListener {
                    if (expandedPositions.contains(position)) {
                        expandedPositions.remove(position)
                    } else {
                        expandedPositions.add(position)
                    }
                    updateExpandState(expandedPositions.contains(position))
                }
            }
            
            private fun updateExpandState(isExpanded: Boolean) {
                layoutMessages.visibility = if (isExpanded) View.VISIBLE else View.GONE
                imageExpand.rotation = if (isExpanded) 180f else 0f
            }
            
            private fun createMessageView(message: Message): View {
                return LayoutInflater.from(itemView.context)
                    .inflate(R.layout.item_queue_message, layoutMessages, false).apply {
                        findViewById<TextView>(R.id.textMsgId).text = message.id
                        findViewById<TextView>(R.id.textMsgTime).text = timeFormat.format(Date(message.timestamp * 1000))
                        findViewById<TextView>(R.id.textMsgFrom).text = "From: ${message.from} → To: ${message.to}"
                        findViewById<TextView>(R.id.textMsgContent).text = message.text
                    }
            }
        }
    }
}
