'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { api, Assessment, UserStats } from '@/lib/api';
import {
  Heart,
  ClipboardList,
  MessageCircle,
  BookOpen,
  TrendingUp,
  Calendar,
  Target,
  Award,
  ChevronRight,
  Smile,
  Meh,
  Frown,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

// 模拟趋势数据
const mockTrendData = [
  { date: '2024-01', score: 12, type: 'PHQ-9' },
  { date: '2024-02', score: 10, type: 'PHQ-9' },
  { date: '2024-03', score: 8, type: 'PHQ-9' },
  { date: '2024-04', score: 6, type: 'PHQ-9' },
  { date: '2024-05', score: 5, type: 'PHQ-9' },
];

// 心情图标映射
const moodIcons: Record<string, React.ElementType> = {
  good: Smile,
  neutral: Meh,
  bad: Frown,
  warning: AlertTriangle,
};

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [recentAssessments, setRecentAssessments] = useState<Assessment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        // 加载用户统计
        const statsResponse = await api.getUserStats();
        if (statsResponse.success && statsResponse.data) {
          setStats(statsResponse.data);
        }

        // 加载评估历史
        const historyResponse = await api.getAssessmentHistory();
        if (historyResponse.success && historyResponse.data) {
          setRecentAssessments(historyResponse.data.assessments.slice(0, 5));
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated]);

  // 获取心情状态
  const getMoodStatus = (score?: number) => {
    if (!score) return { status: 'neutral', label: '暂无数据', color: 'gray' };
    if (score <= 4) return { status: 'good', label: '状态良好', color: 'green' };
    if (score <= 9) return { status: 'neutral', label: '轻微波动', color: 'yellow' };
    if (score <= 14) return { status: 'bad', label: '需要关注', color: 'orange' };
    return { status: 'warning', label: '建议咨询', color: 'red' };
  };

  const moodStatus = getMoodStatus(stats?.averageScore);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Loader2 size={40} className="animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
            欢迎回来，{user?.nickname || '用户'}
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            今天是 {new Date().toLocaleDateString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* 快速操作卡片 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Link
            href="/assessment"
            className="card p-4 lg:p-6 hover:shadow-lg transition-shadow group"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">心理评估</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">开始评估</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <ClipboardList size={24} className="text-blue-500" />
              </div>
            </div>
          </Link>

          <Link
            href="/chat"
            className="card p-4 lg:p-6 hover:shadow-lg transition-shadow group"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">AI 对话</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">开始对话</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <MessageCircle size={24} className="text-purple-500" />
              </div>
            </div>
          </Link>

          <Link
            href="/cbt"
            className="card p-4 lg:p-6 hover:shadow-lg transition-shadow group"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">CBT 课程</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">继续学习</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <BookOpen size={24} className="text-orange-500" />
              </div>
            </div>
          </Link>

          <Link
            href="/profile"
            className="card p-4 lg:p-6 hover:shadow-lg transition-shadow group"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">个人资料</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">查看详情</p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Target size={24} className="text-green-500" />
              </div>
            </div>
          </Link>
        </div>

        {/* 主要内容区域 */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* 左侧：心理健康概览 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 心理健康状态卡片 */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  心理健康概览
                </h2>
                <Link
                  href="/assessment"
                  className="text-sm text-primary-500 hover:text-primary-600 flex items-center space-x-1"
                >
                  <span>详细报告</span>
                  <ChevronRight size={16} />
                </Link>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 mb-6">
                {/* 当前状态 */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className={`w-10 h-10 bg-${moodStatus.color}-100 dark:bg-${moodStatus.color}-900/30 rounded-full flex items-center justify-center`}>
                      {React.createElement(moodIcons[moodStatus.status], {
                        size: 20,
                        className: `text-${moodStatus.color}-500`,
                      })}
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">当前状态</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{moodStatus.label}</p>
                    </div>
                  </div>
                </div>

                {/* 评估次数 */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                      <ClipboardList size={20} className="text-blue-500" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">评估次数</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{stats?.totalAssessments || 0}</p>
                    </div>
                  </div>
                </div>

                {/* 连续天数 */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center">
                      <Award size={20} className="text-orange-500" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">连续打卡</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{stats?.streak || 0} 天</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 趋势图表 */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
                  评估趋势 (PHQ-9)
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats?.moodTrend || mockTrendData}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
                      <YAxis stroke="#9ca3af" fontSize={12} domain={[0, 27]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#0ea5e9"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorScore)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* 最近评估 */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  最近评估记录
                </h2>
                <Link
                  href="/assessment"
                  className="text-sm text-primary-500 hover:text-primary-600 flex items-center space-x-1"
                >
                  <span>查看全部</span>
                  <ChevronRight size={16} />
                </Link>
              </div>

              {recentAssessments.length > 0 ? (
                <div className="space-y-3">
                  {recentAssessments.map((assessment) => (
                    <div
                      key={assessment.id}
                      className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl"
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          assessment.type === 'PHQ-9' ? 'bg-blue-100 dark:bg-blue-900/30' :
                          assessment.type === 'GAD-7' ? 'bg-purple-100 dark:bg-purple-900/30' :
                          'bg-green-100 dark:bg-green-900/30'
                        }`}>
                          <ClipboardList size={18} className={
                            assessment.type === 'PHQ-9' ? 'text-blue-500' :
                            assessment.type === 'GAD-7' ? 'text-purple-500' :
                            'text-green-500'
                          } />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{assessment.type}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {new Date(assessment.createdAt).toLocaleDateString('zh-CN')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900 dark:text-white">{assessment.score} 分</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{assessment.severity}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ClipboardList size={40} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-500 dark:text-gray-400">暂无评估记录</p>
                  <Link
                    href="/assessment"
                    className="mt-4 inline-block px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    开始第一次评估
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* 右侧：快捷信息 */}
          <div className="space-y-6">
            {/* 今日建议 */}
            <div className="card p-6 bg-gradient-to-br from-primary-50 to-secondary-50 dark:from-primary-900/20 dark:to-secondary-900/20">
              <div className="flex items-center space-x-2 mb-4">
                <Heart size={20} className="text-primary-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">今日建议</h2>
              </div>
              <div className="space-y-4">
                <div className="p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    建议您今天进行一次简短的心理评估，了解当前的情绪状态。
                  </p>
                </div>
                <div className="p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    尝试与 AI 助手聊聊最近的感受，获得情感支持。
                  </p>
                </div>
                <div className="p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    继续学习 CBT 课程，提升心理韧性。
                  </p>
                </div>
              </div>
            </div>

            {/* CBT 课程进度 */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">课程进度</h2>
                <Link
                  href="/cbt"
                  className="text-sm text-primary-500 hover:text-primary-600"
                >
                  继续学习
                </Link>
              </div>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">认知重构基础</span>
                    <span className="text-sm font-medium text-primary-500">60%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                    <div className="w-[60%] h-full bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">情绪管理技巧</span>
                    <span className="text-sm font-medium text-primary-500">30%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                    <div className="w-[30%] h-full bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">压力应对策略</span>
                    <span className="text-sm font-medium text-gray-400">未开始</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                    <div className="w-0 h-full bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full" />
                  </div>
                </div>
              </div>
            </div>

            {/* 日程提醒 */}
            <div className="card p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Calendar size={20} className="text-primary-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">日程提醒</h2>
              </div>
              <div className="space-y-3">
                <div className="flex items-center space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">每周评估提醒</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">每周一 09:00</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <div className="w-2 h-2 bg-purple-500 rounded-full" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">CBT 课程学习</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">每天 20:00</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}