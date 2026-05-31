'use client';

import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  Edit3,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from 'lucide-react';

interface Reminder {
  id: number;
  title: string;
  description: string;
  time: string;
  enabled: boolean;
  type: 'assessment' | 'cbt' | 'custom';
}

const initialReminders: Reminder[] = [
  {
    id: 1,
    title: '每周心理评估',
    description: '进行每周一次的心理健康评估',
    time: '09:00',
    enabled: true,
    type: 'assessment',
  },
  {
    id: 2,
    title: 'CBT 课程学习',
    description: '学习认知行为疗法课程',
    time: '20:00',
    enabled: true,
    type: 'cbt',
  },
];

const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export default function SchedulePage() {
  const [reminders, setReminders] = useState<Reminder[]>(initialReminders);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [newReminder, setNewReminder] = useState({
    title: '',
    description: '',
    time: '09:00',
    type: 'custom' as const,
  });

  const monthNames = [
    '1月',
    '2月',
    '3月',
    '4月',
    '5月',
    '6月',
    '7月',
    '8月',
    '9月',
    '10月',
    '11月',
    '12月',
  ];

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    return { days, firstDay };
  };

  const { days, firstDay } = getDaysInMonth(currentDate);

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const toggleReminder = (id: number) => {
    setReminders(
      reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const deleteReminder = (id: number) => {
    setReminders(reminders.filter((r) => r.id !== id));
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    setReminders([
      ...reminders,
      {
        ...newReminder,
        id: Date.now(),
        enabled: true,
      },
    ]);
    setNewReminder({
      title: '',
      description: '',
      time: '09:00',
      type: 'custom',
    });
    setShowAddModal(false);
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'assessment':
        return 'text-blue-500 bg-blue-100 dark:bg-blue-900/30';
      case 'cbt':
        return 'text-orange-500 bg-orange-100 dark:bg-orange-900/30';
      default:
        return 'text-purple-500 bg-purple-100 dark:bg-purple-900/30';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'assessment':
        return CheckCircle2;
      case 'cbt':
        return BookOpen;
      default:
        return Bell;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* 页面标题 */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
              日程安排
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              管理您的心理健康提醒和日程
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg font-medium transition-colors"
          >
            <Plus size={20} />
            <span>添加提醒</span>
          </button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* 日历 */}
          <div className="lg:col-span-2">
            <div className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <button
                  onClick={prevMonth}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <ChevronLeft size={20} className="text-gray-600 dark:text-gray-400" />
                </button>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {currentDate.getFullYear()}年 {monthNames[currentDate.getMonth()]}
                </h2>
                <button
                  onClick={nextMonth}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <ChevronRight size={20} className="text-gray-600 dark:text-gray-400" />
                </button>
              </div>

              {/* 星期 */}
              <div className="grid grid-cols-7 gap-2 mb-2">
                {weekDays.map((day) => (
                  <div
                    key={day}
                    className="text-center text-sm font-medium text-gray-500 dark:text-gray-400 py-2"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* 日期 */}
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: firstDay }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {Array.from({ length: days }).map((_, i) => {
                  const day = i + 1;
                  const isToday =
                    day === new Date().getDate() &&
                    currentDate.getMonth() === new Date().getMonth() &&
                    currentDate.getFullYear() === new Date().getFullYear();
                  return (
                    <div
                      key={day}
                      className={`aspect-square flex items-center justify-center rounded-lg text-sm cursor-pointer transition-colors ${
                        isToday
                          ? 'bg-primary-500 text-white font-medium'
                          : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 提醒列表 */}
          <div className="space-y-6">
            <div className="card p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Bell size={20} className="text-primary-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  我的提醒
                </h2>
              </div>

              <div className="space-y-3">
                {reminders.map((reminder) => {
                  const Icon = getTypeIcon(reminder.type);
                  return (
                    <div
                      key={reminder.id}
                      className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-3">
                          <div
                            className={`p-2 rounded-lg ${getTypeColor(reminder.type)}`}
                          >
                            <Icon size={16} />
                          </div>
                          <div>
                            <h3 className="font-medium text-gray-900 dark:text-white">
                              {reminder.title}
                            </h3>
                            {reminder.description && (
                              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                {reminder.description}
                              </p>
                            )}
                            <div className="flex items-center space-x-2 mt-2">
                              <Clock size={14} className="text-gray-400" />
                              <span className="text-sm text-gray-500 dark:text-gray-400">
                                {reminder.time}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => toggleReminder(reminder.id)}
                            className={`w-10 h-6 rounded-full transition-colors ${
                              reminder.enabled
                                ? 'bg-primary-500'
                                : 'bg-gray-300 dark:bg-gray-600'
                            }`}
                          >
                            <div
                              className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                                reminder.enabled ? 'translate-x-5' : 'translate-x-0.5'
                              }`}
                            />
                          </button>
                          <button
                            onClick={() => deleteReminder(reminder.id)}
                            className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 今日任务 */}
            <div className="card p-6 bg-gradient-to-br from-primary-50 to-secondary-50 dark:from-primary-900/20 dark:to-secondary-900/20">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                今日建议
              </h3>
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <CheckCircle2 size={18} className="text-green-500 mt-0.5" />
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    完成一次心理评估
                  </p>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle2 size={18} className="text-green-500 mt-0.5" />
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    学习 10 分钟 CBT 课程
                  </p>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle2 size={18} className="text-gray-300 dark:text-gray-600 mt-0.5" />
                  <p className="text-sm text-gray-500 dark:text-gray-500">
                    进行深呼吸练习
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 添加提醒模态框 */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                添加新提醒
              </h3>
              <form onSubmit={handleAddReminder} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    标题
                  </label>
                  <input
                    type="text"
                    value={newReminder.title}
                    onChange={(e) =>
                      setNewReminder({ ...newReminder, title: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                    placeholder="提醒标题"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    描述
                  </label>
                  <textarea
                    value={newReminder.description}
                    onChange={(e) =>
                      setNewReminder({ ...newReminder, description: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white resize-none"
                    placeholder="提醒描述（可选）"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    时间
                  </label>
                  <input
                    type="time"
                    value={newReminder.time}
                    onChange={(e) =>
                      setNewReminder({ ...newReminder, time: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    类型
                  </label>
                  <select
                    value={newReminder.type}
                    onChange={(e) =>
                      setNewReminder({
                        ...newReminder,
                        type: e.target.value as any,
                      })
                    }
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                  >
                    <option value="assessment">心理评估</option>
                    <option value="cbt">CBT 课程</option>
                    <option value="custom">自定义</option>
                  </select>
                </div>
                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg font-medium transition-colors"
                  >
                    添加
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
