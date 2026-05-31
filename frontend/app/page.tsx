'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import {
  Brain,
  MessageCircle,
  ClipboardList,
  BookOpen,
  Shield,
  Heart,
  ArrowRight,
  CheckCircle,
  Star,
  Users,
  TrendingUp,
} from 'lucide-react';

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: ClipboardList,
      title: '专业评估',
      description: '采用国际标准的 PHQ-9 和 GAD-7 量表，科学评估您的心理健康状况',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      icon: MessageCircle,
      title: 'AI 对话',
      description: '24/7 在线的 AI 心理助手，随时倾听您的心声，提供情感支持',
      color: 'from-purple-500 to-pink-500',
    },
    {
      icon: BookOpen,
      title: 'CBT 课程',
      description: '基于认知行为疗法的系统课程，帮助您建立积极的心理模式',
      color: 'from-orange-500 to-red-500',
    },
    {
      icon: TrendingUp,
      title: '成长追踪',
      description: '记录您的心理健康变化，可视化展示您的成长轨迹',
      color: 'from-green-500 to-teal-500',
    },
  ];

  const stats = [
    { value: '10万+', label: '用户信赖' },
    { value: '50万+', label: '评估完成' },
    { value: '4.9', label: '用户评分' },
    { value: '24/7', label: '全天候服务' },
  ];

  const testimonials = [
    {
      content: 'MindEase 帮助我更好地了解自己的情绪状态，AI 对话功能让我在深夜也能找到倾诉的对象。',
      author: '小王',
      role: '大学生',
      rating: 5,
    },
    {
      content: 'CBT 课程非常实用，让我学会了如何管理焦虑情绪。感谢这个平台！',
      author: '李女士',
      role: '职场人士',
      rating: 5,
    },
    {
      content: '定期评估让我能够追踪自己的心理健康变化，这是一个非常贴心的功能。',
      author: '张先生',
      role: '自由职业',
      rating: 5,
    },
  ];

  return (
    <div className="min-h-screen">
      {/* 导航栏 */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center">
                <Brain size={24} className="text-white" />
              </div>
              <span className="text-xl font-bold gradient-text">MindEase</span>
            </Link>

            <div className="flex items-center space-x-4">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg font-medium transition-colors"
                >
                  进入仪表盘
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-primary-500 font-medium transition-colors"
                  >
                    登录
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 text-white rounded-lg font-medium transition-all"
                  >
                    免费注册
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero 区域 */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-primary-50/50 to-white dark:from-gray-900 dark:to-gray-900">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <div className="inline-flex items-center space-x-2 px-4 py-2 bg-primary-100 dark:bg-primary-900/30 rounded-full mb-6">
              <Shield size={16} className="text-primary-600 dark:text-primary-400" />
              <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                专业认证 · 数据安全 · 隐私保护
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white mb-6">
              您的 AI 心理健康助手
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
              心晴 MindEase 提供专业的心理评估、AI 对话支持和认知行为疗法课程，
              帮助您更好地了解自己，守护心理健康。
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href={isAuthenticated ? '/dashboard' : '/register'}
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 text-white rounded-xl font-semibold text-lg transition-all shadow-lg shadow-primary-500/25 flex items-center justify-center space-x-2"
              >
                <span>立即开始</span>
                <ArrowRight size={20} />
              </Link>
              <Link
                href="/assessment"
                className="w-full sm:w-auto px-8 py-4 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-xl font-semibold text-lg border-2 border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-600 transition-all flex items-center justify-center space-x-2"
              >
                <ClipboardList size={20} />
                <span>免费评估</span>
              </Link>
            </div>
          </div>

          {/* 统计数据 */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl sm:text-4xl font-bold gradient-text mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-600 dark:text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 功能介绍 */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              全方位心理健康服务
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              我们提供专业的心理健康工具，帮助您了解自己、管理情绪、提升心理韧性
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="group p-6 bg-gray-50 dark:bg-gray-700 rounded-2xl hover:shadow-xl transition-all duration-300"
                >
                  <div
                    className={`w-14 h-14 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
                  >
                    <Icon size={28} className="text-white" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 工作流程 */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              简单三步，开启心理健康之旅
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: '完成评估',
                description: '使用专业量表进行心理健康评估，了解当前状态',
              },
              {
                step: '02',
                title: '获取建议',
                description: 'AI 分析评估结果，提供个性化的心理健康建议',
              },
              {
                step: '03',
                title: '持续成长',
                description: '通过 CBT 课程和 AI 对话，持续改善心理健康',
              },
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className="text-6xl font-bold text-primary-100 dark:text-primary-900/30 mb-4">
                  {item.step}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 用户评价 */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              用户心声
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300">
              听听他们怎么说
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="p-6 bg-gray-50 dark:bg-gray-700 rounded-2xl"
              >
                <div className="flex items-center space-x-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} size={16} className="text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  "{testimonial.content}"
                </p>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center">
                    <span className="text-white font-medium">
                      {testimonial.author[0]}
                    </span>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">
                      {testimonial.author}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {testimonial.role}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA 区域 */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-primary-500 to-secondary-500">
        <div className="max-w-4xl mx-auto text-center">
          <Heart size={48} className="text-white/80 mx-auto mb-6" />
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            开始关注您的心理健康
          </h2>
          <p className="text-xl text-white/90 mb-8">
            每一步都算数，让我们一起守护您的心灵
          </p>
          <Link
            href={isAuthenticated ? '/dashboard' : '/register'}
            className="inline-flex items-center space-x-2 px-8 py-4 bg-white text-primary-600 rounded-xl font-semibold text-lg hover:bg-gray-100 transition-colors shadow-lg"
          >
            <span>立即加入</span>
            <ArrowRight size={20} />
          </Link>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 bg-gray-900 text-gray-400">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
                  <Brain size={18} className="text-white" />
                </div>
                <span className="text-lg font-bold text-white">MindEase</span>
              </div>
              <p className="text-sm">
                心晴 MindEase，您的 AI 心理健康助手，提供专业的心理健康服务。
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">产品</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/assessment" className="hover:text-white transition-colors">心理评估</Link></li>
                <li><Link href="/chat" className="hover:text-white transition-colors">AI 对话</Link></li>
                <li><Link href="/cbt" className="hover:text-white transition-colors">CBT 课程</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">支持</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/help" className="hover:text-white transition-colors">帮助中心</Link></li>
                <li><Link href="/privacy" className="hover:text-white transition-colors">隐私政策</Link></li>
                <li><Link href="/terms" className="hover:text-white transition-colors">服务条款</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">联系我们</h4>
              <ul className="space-y-2 text-sm">
                <li>support@mindease.com</li>
                <li>工作日 9:00 - 18:00</li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-gray-800 text-center text-sm">
            <p>&copy; {new Date().getFullYear()} MindEase. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}