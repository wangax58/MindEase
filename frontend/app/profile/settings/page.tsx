'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useUIStore } from '@/lib/store';
import {
  Bell,
  Moon,
  Sun,
  Globe,
  Lock,
  Shield,
  Trash2,
  Eye,
  EyeOff,
  Save,
  User,
  Mail,
} from 'lucide-react';

export default function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { darkMode, toggleDarkMode } = useUIStore();
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    nickname: user?.nickname || '',
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [notifications, setNotifications] = useState({
    email: true,
    push: true,
    assessmentReminder: true,
    weeklyReport: true,
  });

  const [privacy, setPrivacy] = useState({
    profileVisible: false,
    shareData: false,
  });

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await updateProfile({
        nickname: formData.nickname,
        email: formData.email,
      });
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
            账户设置
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            管理您的账户偏好和隐私设置
          </p>
        </div>

        <div className="space-y-6">
          {/* 个人信息 */}
          <div className="card p-6">
            <div className="flex items-center space-x-2 mb-6">
              <User size={20} className="text-primary-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                个人信息
              </h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  用户名
                </label>
                <input
                  type="text"
                  value={formData.nickname}
                  onChange={(e) =>
                    setFormData({ ...formData, nickname: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  邮箱
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                />
              </div>
              <div className="flex justify-end">
                <button
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className="flex items-center space-x-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                >
                  {isSaving ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  <span>{isSaving ? '保存中...' : '保存修改'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 修改密码 */}
          <div className="card p-6">
            <div className="flex items-center space-x-2 mb-6">
              <Lock size={20} className="text-primary-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                修改密码
              </h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  当前密码
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.currentPassword}
                    onChange={(e) =>
                      setFormData({ ...formData, currentPassword: e.target.value })
                    }
                    className="w-full px-4 py-2 pr-12 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  新密码
                </label>
                <input
                  type="password"
                  value={formData.newPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, newPassword: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  确认新密码
                </label>
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, confirmPassword: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                />
              </div>
              <div className="flex justify-end">
                <button className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg font-medium transition-colors">
                  更新密码
                </button>
              </div>
            </div>
          </div>

          {/* 通知设置 */}
          <div className="card p-6">
            <div className="flex items-center space-x-2 mb-6">
              <Bell size={20} className="text-primary-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                通知设置
              </h2>
            </div>
            <div className="space-y-4">
              {[
                {
                  key: 'email',
                  label: '邮件通知',
                  description: '接收重要更新和活动通知',
                },
                {
                  key: 'push',
                  label: '推送通知',
                  description: '接收实时提醒和消息',
                },
                {
                  key: 'assessmentReminder',
                  label: '评估提醒',
                  description: '定期提醒进行心理评估',
                },
                {
                  key: 'weeklyReport',
                  label: '周度报告',
                  description: '每周接收心理健康报告',
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl"
                >
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {item.label}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {item.description}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setNotifications({
                        ...notifications,
                        [item.key]: !notifications[item.key as keyof typeof notifications],
                      })
                    }
                    className={`w-12 h-6 rounded-full transition-colors ${
                      notifications[item.key as keyof typeof notifications]
                        ? 'bg-primary-500'
                        : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        notifications[item.key as keyof typeof notifications]
                          ? 'translate-x-6'
                          : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 外观设置 */}
          <div className="card p-6">
            <div className="flex items-center space-x-2 mb-6">
              {darkMode ? (
                <Moon size={20} className="text-primary-500" />
              ) : (
                <Sun size={20} className="text-primary-500" />
              )}
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                外观设置
              </h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    深色模式
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    切换应用的显示主题
                  </p>
                </div>
                <button
                  onClick={toggleDarkMode}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    darkMode ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      darkMode ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                <div className="flex items-center space-x-3">
                  <Globe size={20} className="text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      语言
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      简体中文
                    </p>
                  </div>
                </div>
                <button className="text-primary-500 hover:text-primary-600 text-sm font-medium">
                  更改
                </button>
              </div>
            </div>
          </div>

          {/* 隐私设置 */}
          <div className="card p-6">
            <div className="flex items-center space-x-2 mb-6">
              <Shield size={20} className="text-primary-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                隐私设置
              </h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    个人资料可见
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    允许其他用户查看您的个人资料
                  </p>
                </div>
                <button
                  onClick={() =>
                    setPrivacy({ ...privacy, profileVisible: !privacy.profileVisible })
                  }
                  className={`w-12 h-6 rounded-full transition-colors ${
                    privacy.profileVisible
                      ? 'bg-primary-500'
                      : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      privacy.profileVisible ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    数据分享
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    允许匿名分享数据以改进服务
                  </p>
                </div>
                <button
                  onClick={() =>
                    setPrivacy({ ...privacy, shareData: !privacy.shareData })
                  }
                  className={`w-12 h-6 rounded-full transition-colors ${
                    privacy.shareData
                      ? 'bg-primary-500'
                      : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      privacy.shareData ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* 危险区域 */}
          <div className="card p-6 border border-red-200 dark:border-red-800">
            <div className="flex items-center space-x-2 mb-6">
              <Trash2 size={20} className="text-red-500" />
              <h2 className="text-lg font-semibold text-red-600 dark:text-red-400">
                危险区域
              </h2>
            </div>
            <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl">
              <p className="text-sm text-red-600 dark:text-red-400 mb-4">
                删除账户后，您的所有数据将被永久删除，无法恢复。
              </p>
              <button className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors">
                删除账户
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
