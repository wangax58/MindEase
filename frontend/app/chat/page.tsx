'use client';

import React, { useState, useEffect } from 'react';
import ChatWindow from '@/components/ChatWindow';
import { useChatStore } from '@/lib/store';
import { api, ChatSession } from '@/lib/api';
import {
  MessageCircle,
  Plus,
  Trash2,
  Clock,
  Loader2,
  Search,
  MoreVertical,
} from 'lucide-react';

export default function ChatPage() {
  const { sessions, setSessions, currentSession, setCurrentSession, addSession, removeSession } = useChatStore();
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMenu, setShowMenu] = useState<string | null>(null);

  // 加载会话列表
  useEffect(() => {
    const loadSessions = async () => {
      setIsLoading(true);
      try {
        const response = await api.getChatSessions();
        if (response.success && response.data) {
          setSessions(response.data);
        }
      } catch (error) {
        console.error('Failed to load sessions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSessions();
  }, [setSessions]);

  // 创建新会话
  const handleNewSession = () => {
    setCurrentSession(null);
  };

  // 删除会话
  const handleDeleteSession = async (sessionId: string) => {
    try {
      const response = await api.deleteChatSession(sessionId);
      if (response.success) {
        removeSession(sessionId);
        if (currentSession?.id === sessionId) {
          setCurrentSession(null);
        }
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
    setShowMenu(null);
  };

  // 过滤会话
  const filteredSessions = sessions.filter((session) =>
    session.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
      {/* 会话列表侧边栏 */}
      <div className="w-64 lg:w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        {/* 头部 */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              对话列表
            </h2>
            <button
              onClick={handleNewSession}
              className="p-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
              title="新对话"
            >
              <Plus size={20} />
            </button>
          </div>
          {/* 搜索 */}
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索对话..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-700 border-0 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none text-gray-900 dark:text-white placeholder-gray-400"
            />
          </div>
        </div>

        {/* 会话列表 */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 size={24} className="animate-spin text-primary-500" />
            </div>
          ) : filteredSessions.length > 0 ? (
            <div className="p-2 space-y-1">
              {filteredSessions.map((session) => (
                <div
                  key={session.id}
                  className={`group relative p-3 rounded-lg cursor-pointer transition-colors ${
                    currentSession?.id === session.id
                      ? 'bg-primary-50 dark:bg-primary-900/30'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                  onClick={() => setCurrentSession(session)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white truncate">
                        {session.title}
                      </p>
                      <div className="flex items-center space-x-2 mt-1 text-xs text-gray-500 dark:text-gray-400">
                        <Clock size={12} />
                        <span>
                          {new Date(session.updatedAt).toLocaleDateString('zh-CN')}
                        </span>
                      </div>
                    </div>
                    {/* 更多操作 */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowMenu(showMenu === session.id ? null : session.id);
                      }}
                      className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <MoreVertical size={16} className="text-gray-400" />
                    </button>
                  </div>

                  {/* 删除菜单 */}
                  {showMenu === session.id && (
                    <div className="absolute right-2 top-12 bg-white dark:bg-gray-700 rounded-lg shadow-lg border border-gray-200 dark:border-gray-600 py-1 z-10">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(session.id);
                        }}
                        className="flex items-center space-x-2 px-4 py-2 text-sm text-red-500 hover:bg-gray-100 dark:hover:bg-gray-600 w-full"
                      >
                        <Trash2 size={14} />
                        <span>删除对话</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <MessageCircle size={40} className="text-gray-400 mb-3" />
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                {searchQuery ? '没有找到匹配的对话' : '暂无对话记录'}
              </p>
              <button
                onClick={handleNewSession}
                className="mt-4 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-sm font-medium transition-colors"
              >
                开始新对话
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 对话窗口 */}
      <div className="flex-1 flex flex-col">
        <ChatWindow
          sessionId={currentSession?.id}
          onNewSession={handleNewSession}
        />
      </div>

      {/* 点击外部关闭菜单 */}
      {showMenu && (
        <div
          className="fixed inset-0 z-[-1]"
          onClick={() => setShowMenu(null)}
        />
      )}
    </div>
  );
}