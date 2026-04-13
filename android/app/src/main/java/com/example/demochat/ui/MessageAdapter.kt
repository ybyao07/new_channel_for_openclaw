package com.example.demochat.ui

import android.graphics.Color
import android.text.method.LinkMovementMethod
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.example.demochat.R
import com.example.demochat.databinding.ItemMessageBinding
import com.example.demochat.model.Message
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MessageAdapter : RecyclerView.Adapter<MessageAdapter.MessageViewHolder>() {
    
    private val messages = mutableListOf<Message>()
    private val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())
    
    fun submitList(newMessages: List<Message>) {
        messages.clear()
        messages.addAll(newMessages)
        notifyDataSetChanged()
    }
    
    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): MessageViewHolder {
        val binding = ItemMessageBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return MessageViewHolder(binding)
    }
    
    override fun onBindViewHolder(holder: MessageViewHolder, position: Int) {
        holder.bind(messages[position])
    }
    
    override fun getItemCount(): Int = messages.size
    
    inner class MessageViewHolder(
        private val binding: ItemMessageBinding
    ) : RecyclerView.ViewHolder(binding.root) {
        
        fun bind(message: Message) {
            val isUserMessage = message.isUserMessage()
            val isAccessDenied = message.isAccessDenied()
            
            with(binding) {
                val avatar = when {
                    isUserMessage -> "👤"
                    isAccessDenied -> "🚫"
                    else -> "🤖"
                }
                
                val sender = when {
                    isUserMessage -> message.from
                    isAccessDenied -> "系统提示"
                    else -> "OpenClaw"
                }
                
                val time = timeFormat.format(Date(message.timestamp * 1000))
                
                textAvatar.text = avatar
                textSender.text = sender
                textTime.text = time
                textMessage.text = message.text
                textMessageId.text = "ID: ${message.id}"

                val layoutParams = cardMessage.layoutParams as LinearLayout.LayoutParams

                if (isUserMessage) {
                    layoutParams.gravity = Gravity.END
                    cardMessage.setCardBackgroundColor(Color.parseColor("#DCF8C6"))
                } else {
                    layoutParams.gravity = Gravity.START
                    if (isAccessDenied) {
                        cardMessage.setCardBackgroundColor(Color.parseColor("#FFEBEE"))
                    } else {
                        cardMessage.setCardBackgroundColor(Color.WHITE)
                    }
                }

                cardMessage.layoutParams = layoutParams

                if (isAccessDenied) {
                    textMessage.setTextColor(Color.parseColor("#D32F2F"))
                } else {
                    textMessage.setTextColor(Color.BLACK)
                }
            }
        }
    }
}
