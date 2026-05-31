'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useChatStore } from '@/lib/store';
import { api, ChatMessage } from '@/lib/api';
import {
  Send,
  Loader2,
  Bot,
  User,
  Smile,
  Frown,
  Meh,
  Heart,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

interface ChatWindowProps {
  sessionId?: string;
  onNewSession?: () => void;
}

// 情绪图标映射
const emotionIcons: Record<string, React.ElementType> = {
  happy: Smile,
  sad: Frown,
  neutral: Meh,
  caring: Heart,
  supportive: Sparkles,
};

export default function ChatWindow({ sessionId, onNewSession }: ChatWindowProps) {
  const { messages, addMessage, isLoading, setIsLoading, setMessages } = useChatStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 滚动到底部
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 加载历史消息
  useEffect(() => {
    const loadMessages = async () => {
      if (sessionId) {
        setIsLoading(true);
        try {
          const response = await api.getChatSession(sessionId);
          if (response.success && response.data) {
            setMessages(response.data.messages);
          }
        } catch (error) {
          console.error('Failed to load messages:', error);
        } finally {
          setIsLoading(false);
        }
      } else {
        setMessages([]);
      }
    };

    loadMessages();
  }, [sessionId, setMessages, setIsLoading]);

  // 发送消息
  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    addMessage(userMessage);
    setInput('');
    setIsLoading(true);

    try {
      const response = await api.sendMessage(sessionId || null, input.trim());
      
      if (response.success && response.data) {
        addMessage(response.data);
      } else {
        // 添加错误消息
        addMessage({
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: '抱歉，我遇到了一些问题。请稍后再试。',
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      addMessage({
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '网络连接出现问题，请检查您的网络后重试。',
        timestamp: new Date().toISOString(),
      });
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  // 处理键盘事件
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // 快捷回复建议
  const quickReplies = [
    '我今天感觉很累',
    '最近压力很大',
    '我想聊聊我的感受',
    '给我一些建议',
  ];

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900">
      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center mb-4">
              <Bot size={40} className="text-white" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              您好，我是 MindEase 助手
            </h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md mb-6">
              我在这里倾听您的心声，为您提供支持和建议。请随时分享您的感受。
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {quickReplies.map((reply, index) => (
                <button
                  key={index}
                  onClick={() => setInput(reply)}
                  className="px-4 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-sm border border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-600 transition-colors"
                >
                  {reply}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.map((message) => {
              const isUser = message.role === 'user';
              const EmotionIcon = message.emotion ? emotionIcons[message.emotion] : null;

              return (
                <div
                  key={message.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`flex items-start space-x-3 max-w-[80%] ${
                      isUser ? 'flex-row-reverse space-x-reverse' : ''
                    }`}
                  >
                    {/* 头像 */}
                    <div
                      className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                        isUser
                          ? 'bg-primary-500'
                          : 'bg-gradient-to-br from-primary-400 to-secondary-400'
                      }`}
                    >
                      {isUser ? (
                        <User size={18} className="text-white" />
                      ) : (
                        <Bot size={18} className="text-white" />
                      )}
                    </div>

                    {/* 消息内容 */}
                    <div
                      className={`rounded-2xl px-4 py-3 ${
                        isUser
                          ? 'bg-primary-500 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm'
                      }`}
                    >
                      <p className="text-sm md:text-base whitespace-pre-wrap">{message.content}</p>
                      {EmotionIcon && !isUser && (
                        <div className="flex items-center space-x-1 mt-2 pt-2 border-t border-gray-100 dark:border-gray-700">
                          <EmotionIcon size={14} className="text-primary-500" />
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            检测到情绪：{message.emotion}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* 加载中指示器 */}
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-start space-x-3 max-w-[80%]">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center">
                    <Bot size={18} className="text-white" />
                  </div>
                  <div className="bg-white dark:bg-gray-800 rounded-2xl px-4 py-3 shadow-sm">
                    <div className="flex items-center space-x-2">
                      <Loader2 size={16} className="animate-spin text-primary-500" />
                      <span className="text-sm text-gray-500 dark:text-gray-400">正在思考...</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 输入区域 */}
      <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end space-x-3">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入您的消息..."
                rows={1}
                className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-0 rounded-2xl resize-none focus:ring-2 focus:ring-primary-500 focus:outline-none text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                style={{ minHeight: '48px', maxHeight: '120px' }}
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="flex-shrink-0 w-12 h-12 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-full flex items-center justify-center transition-all"
            >
              {isLoading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Send size={20} />
              )}
            </button>
            {onNewSession && (
              <button
                onClick={onNewSession}
                className="flex-shrink-0 w-12 h-12 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 rounded-full flex items-center justify-center transition-colors"
                title="新对话"
              >
                <RefreshCw size={20} />
              </button>
            )}
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 text-center">
            按 Enter 发送，Shift + Enter 换行
          </p>
        </div>
      </div>
    </div>
  );
}