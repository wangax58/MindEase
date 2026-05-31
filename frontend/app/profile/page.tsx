'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { api, User } from '@/lib/api';
import {
  User as UserIcon,
  Mail,
  Calendar,
  Settings,
  Bell,
  Shield,
  Moon,
  Globe,
  LogOut,
  Camera,
  Save,
  Loader2,
  CheckCircle,
  AlertCircle,
  Edit3,
} from 'lucide-react';
import { useUIStore } from '@/lib/store';

export default function ProfilePage() {
  const { user, logout, updateProfile } = useAuth();
  const { darkMode, toggleDarkMode } = useUIStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editedUser, setEditedUser] = useState({
    username: user?.nickname || '',
    email: user?.email || '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 保存修改
  const handleSave = async () => {
    setIsLoading(true);
    setMessage(null);

    try {
      const result = await updateProfile(editedUser);
      
      if (result.success) {
        setMessage({ type: 'success', text: '个人资料已更新' });
        setIsEditing(false);
      } else {
        setMessage({ type: 'error', text: result.error || '更新失败' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: '更新过程中发生错误' });
    } finally {
      setIsLoading(false);
    }
  };

  // 设置项
  const settingsItems = [
    {
      icon: Moon,
      title: '深色模式',
      description: '切换应用的显示模式',
      action: toggleDarkMode,
      value: darkMode,
      type: 'toggle',
    },
    {
      icon: Bell,
      title: '通知设置',
      description: '管理推送通知和提醒',
      action: () => {},
      value: true,
      type: 'toggle',
    },
    {
      icon: Globe,
      title: '语言设置',
      description: '选择应用显示语言',
      action: () => {},
      value: '简体中文',
      type: 'select',
    },
    {
      icon: Shield,
      title: '隐私设置',
      description: '管理数据隐私和安全选项',
      action: () => {},
      value: null,
      type: 'link',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
            个人资料
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            管理您的账户信息和设置
          </p>
        </div>

        {/* 消息提示 */}
        {message && (
          <div className={`mb-6 flex items-center space-x-2 p-4 rounded-lg ${
            message.type === 'success'
              ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400'
              : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle size={20} />
            ) : (
              <AlertCircle size={20} />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* 个人信息卡片 */}
          <div className="lg:col-span-2">
            <div className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  基本信息
                </h2>
                {!isEditing && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center space-x-2 px-4 py-2 text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                  >
                    <Edit3 size={16} />
                    <span className="text-sm font-medium">编辑</span>
                  </button>
                )}
              </div>

              {/* 头像 */}
              <div className="flex items-center space-x-6 mb-8">
                <div className="relative">
                  <div className="w-24 h-24 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center">
                    {user?.avatar ? (
                      <img src={user.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <UserIcon size={40} className="text-white" />
                    )}
                  </div>
                  <button
                    className="absolute bottom-0 right-0 w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center shadow-lg hover:bg-primary-600 transition-colors"
                    title="更换头像"
                  >
                    <Camera size={14} className="text-white" />
                  </button>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {user?.nickname || '用户'}
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">{user?.email || 'user@example.com'}</p>
                </div>
              </div>

              {/* 信息表单 */}
              <div className="space-y-6">
                {/* 用户名 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    用户名
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedUser.username}
                      onChange={(e) => setEditedUser({ ...editedUser, username: e.target.value })}
                      className="input-field"
                      placeholder="请输入用户名"
                    />
                  ) : (
                    <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <UserIcon size={18} className="text-gray-400" />
                      <span className="text-gray-900 dark:text-white">{user?.nickname || '未设置'}</span>
                    </div>
                  )}
                </div>

                {/* 邮箱 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    邮箱地址
                  </label>
                  {isEditing ? (
                    <input
                      type="email"
                      value={editedUser.email}
                      onChange={(e) => setEditedUser({ ...editedUser, email: e.target.value })}
                      className="input-field"
                      placeholder="请输入邮箱"
                    />
                  ) : (
                    <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <Mail size={18} className="text-gray-400" />
                      <span className="text-gray-900 dark:text-white">{user?.email || '未设置'}</span>
                    </div>
                  )}
                </div>

                {/* 注册时间 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    注册时间
                  </label>
                  <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <Calendar size={18} className="text-gray-400" />
                    <span className="text-gray-900 dark:text-white">
                      {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('zh-CN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      }) : '未知'}
                    </span>
                  </div>
                </div>

                {/* 编辑模式下的按钮 */}
                {isEditing && (
                  <div className="flex items-center space-x-4 pt-4">
                    <button
                      onClick={handleSave}
                      disabled={isLoading}
                      className="flex items-center space-x-2 px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                    >
                      {isLoading ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Save size={18} />
                      )}
                      <span>{isLoading ? '保存中...' : '保存修改'}</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setEditedUser({
                          username: user?.nickname || '',
                          email: user?.email || '',
                        });
                      }}
                      className="px-6 py-3 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg font-medium transition-colors"
                    >
                      取消
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 设置面板 */}
          <div className="space-y-6">
            {/* 设置项 */}
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                设置
              </h2>
              <div className="space-y-4">
                {settingsItems.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <Icon size={18} className="text-gray-400" />
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white text-sm">{item.title}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{item.description}</p>
                        </div>
                      </div>
                      {item.type === 'toggle' && (
                        <button
                          onClick={item.action}
                          className={`w-12 h-6 rounded-full transition-colors ${
                            item.value ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-600'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                              item.value ? 'translate-x-6' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      )}
                      {item.type === 'select' && (
                        <span className="text-sm text-gray-500 dark:text-gray-400">{item.value}</span>
                      )}
                      {item.type === 'link' && (
                        <button className="text-primary-500 hover:text-primary-600">
                          <Settings size={18} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 账户操作 */}
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                账户操作
              </h2>
              <div className="space-y-3">
                <button
                  onClick={logout}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                >
                  <LogOut size={18} />
                  <span className="font-medium">退出登录</span>
                </button>
              </div>
            </div>

            {/* 帮助信息 */}
            <div className="card p-6 bg-gradient-to-r from-primary-50 to-secondary-50 dark:from-primary-900/20 dark:to-secondary-900/20">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">需要帮助?</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                如果您在使用过程中遇到任何问题，请联系我们的客服团队。
              </p>
              <a
                href="mailto:support@mindease.com"
                className="text-sm text-primary-500 hover:text-primary-600 font-medium"
              >
                support@mindease.com
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}