'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  HelpCircle,
  MessageCircle,
  BookOpen,
  ClipboardList,
  Search,
  ChevronDown,
  ChevronUp,
  Mail,
  Phone,
  Globe,
} from 'lucide-react';

const faqs = [
  {
    category: '账户相关',
    questions: [
      {
        question: '如何注册 MindEase 账号?',
        answer: '点击首页的\"注册\"按钮，填写您的邮箱、用户名和密码，完成验证后即可注册成功。您也可以使用第三方账号快速登录。',
      },
      {
        question: '忘记密码怎么办?',
        answer: '在登录页面点击\"忘记密码\"，输入您的注册邮箱，我们会发送重置密码的链接到您的邮箱。',
      },
      {
        question: '如何修改个人信息?',
        answer: '登录后进入\"个人资料\"页面，点击\"编辑\"按钮即可修改您的昵称、头像等个人信息。',
      },
    ],
  },
  {
    category: '心理评估',
    questions: [
      {
        question: '心理评估的结果准确吗?',
        answer: 'MindEase 使用经过科学验证的量表（如 PHQ-9、GAD-7）进行评估，但评估结果仅供参考，不能替代专业医生的诊断。如有需要，请咨询专业心理咨询师。',
      },
      {
        question: '评估记录会被保存吗?',
        answer: '是的，您的评估记录会安全保存在您的账户中，只有您可以查看。您可以在\"心理评估\"页面查看历史记录。',
      },
      {
        question: '多久应该进行一次评估?',
        answer: '建议每周进行一次评估，以跟踪您的心理健康状态变化。如果您感觉状态有明显变化，可以随时进行评估。',
      },
    ],
  },
  {
    category: 'AI 对话',
    questions: [
      {
        question: 'AI 助手可以提供专业心理咨询吗?',
        answer: 'AI 助手可以提供情感支持和心理疏导，但不能替代专业心理咨询师的诊断和治疗。如有严重心理困扰，请寻求专业帮助。',
      },
      {
        question: '对话内容会被保密吗?',
        answer: '是的，您与 AI 助手的对话内容会严格保密，仅用于改善服务质量，不会向第三方泄露。',
      },
    ],
  },
  {
    category: 'CBT 课程',
    questions: [
      {
        question: 'CBT 课程需要付费吗?',
        answer: 'MindEase 的基础 CBT 课程是免费的。我们也提供高级课程，您可以根据需要选择。',
      },
      {
        question: '课程进度可以保存吗?',
        answer: '是的，您的课程学习进度会自动保存，下次登录时可以继续学习。',
      },
    ],
  },
];

const contactMethods = [
  {
    icon: Mail,
    title: '邮件联系',
    content: 'support@mindease.com',
    description: '工作日 24 小时内回复',
  },
  {
    icon: Phone,
    title: '客服热线',
    content: '400-888-8888',
    description: '周一至周日 9:00-21:00',
  },
  {
    icon: Globe,
    title: '在线客服',
    content: '点击联系',
    description: '实时在线咨询',
  },
];

export default function HelpPage() {
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredFaqs = faqs.map((category) => ({
    ...category,
    questions: category.questions.filter(
      (q) =>
        q.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.answer.toLowerCase().includes(searchTerm.toLowerCase())
    ),
  })).filter((category) => category.questions.length > 0);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* 页面标题 */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full mb-4">
            <HelpCircle size={32} className="text-primary-500" />
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-2">
            帮助中心
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            在这里找到您需要的帮助和支持
          </p>
        </div>

        {/* 搜索框 */}
        <div className="card p-4 mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="搜索常见问题..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
            />
          </div>
        </div>

        {/* 快速链接 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Link
            href="/assessment"
            className="card p-4 text-center hover:shadow-lg transition-shadow"
          >
            <ClipboardList size={24} className="mx-auto text-blue-500 mb-2" />
            <p className="font-medium text-gray-900 dark:text-white text-sm">心理评估</p>
          </Link>
          <Link
            href="/chat"
            className="card p-4 text-center hover:shadow-lg transition-shadow"
          >
            <MessageCircle size={24} className="mx-auto text-purple-500 mb-2" />
            <p className="font-medium text-gray-900 dark:text-white text-sm">AI 对话</p>
          </Link>
          <Link
            href="/cbt"
            className="card p-4 text-center hover:shadow-lg transition-shadow"
          >
            <BookOpen size={24} className="mx-auto text-orange-500 mb-2" />
            <p className="font-medium text-gray-900 dark:text-white text-sm">CBT 课程</p>
          </Link>
          <Link
            href="/profile"
            className="card p-4 text-center hover:shadow-lg transition-shadow"
          >
            <HelpCircle size={24} className="mx-auto text-green-500 mb-2" />
            <p className="font-medium text-gray-900 dark:text-white text-sm">个人设置</p>
          </Link>
        </div>

        {/* 常见问题 */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            常见问题
          </h2>
          <div className="space-y-4">
            {filteredFaqs.map((category) => (
              <div key={category.category} className="card p-4">
                <button
                  onClick={() =>
                    setOpenCategory(
                      openCategory === category.category ? null : category.category
                    )
                  }
                  className="w-full flex items-center justify-between text-left"
                >
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {category.category}
                  </span>
                  {openCategory === category.category ? (
                    <ChevronUp size={20} className="text-gray-400" />
                  ) : (
                    <ChevronDown size={20} className="text-gray-400" />
                  )}
                </button>
                {openCategory === category.category && (
                  <div className="mt-4 space-y-4">
                    {category.questions.map((faq, index) => (
                      <div key={index} className="border-l-4 border-primary-500 pl-4">
                        <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                          {faq.question}
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400 text-sm">
                          {faq.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 联系我们 */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            联系我们
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            {contactMethods.map((method, index) => {
              const Icon = method.icon;
              return (
                <div key={index} className="card p-6 text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-full mb-4">
                    <Icon size={24} className="text-primary-500" />
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                    {method.title}
                  </h3>
                  <p className="text-primary-500 font-medium mb-1">{method.content}</p>
                  <p className="text-gray-500 dark:text-gray-400 text-sm">
                    {method.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
