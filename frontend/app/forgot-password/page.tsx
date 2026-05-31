'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Brain,
  Mail,
  Loader2,
  AlertCircle,
  CheckCircle,
  ArrowLeft,
} from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
      } else {
        setError(data.message || '发送重置邮件失败，请稍后重试');
      }
    } catch (err) {
      setError('网络错误，请检查您的网络连接后重试');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/login"
          className="inline-flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-primary-500 mb-8 transition-colors"
        >
          <ArrowLeft size={20} />
          <span>返回登录</span>
        </Link>

        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-2">
            <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center">
              <Brain size={28} className="text-white" />
            </div>
            <span className="text-2xl font-bold gradient-text">MindEase</span>
          </Link>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          {success ? (
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={32} className="text-green-500" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                邮件已发送
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                我们已向 <span className="font-medium text-primary-500">{email}</span> 发送了密码重置邮件。
                请查收邮件并按照提示重置您的密码。
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mb-6">
                没有收到邮件？请检查您的垃圾邮件文件夹，或稍后重试。
              </p>
              <Link
                href="/login"
                className="inline-flex items-center justify-center w-full py-3 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 text-white rounded-lg font-semibold transition-all"
              >
                返回登录
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  忘记密码？
                </h2>
                <p className="mt-2 text-gray-600 dark:text-gray-400">
                  输入您的注册邮箱，我们将发送密码重置链接
                </p>
              </div>

              {error && (
                <div className="flex items-center space-x-2 p-4 mb-6 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
                  <AlertCircle size={20} />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                  >
                    邮箱地址
                  </label>
                  <div className="relative">
                    <Mail
                      size={20}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="请输入您的注册邮箱"
                      required
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all text-gray-900 dark:text-white placeholder-gray-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 text-white rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      <span>发送中...</span>
                    </>
                  ) : (
                    <span>发送重置链接</span>
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
                想起密码了？{' '}
                <Link
                  href="/login"
                  className="text-primary-500 hover:text-primary-600 dark:text-primary-400 font-medium"
                >
                  返回登录
                </Link>
              </p>
            </>
          )}
        </div>

        <p className="mt-8 text-center text-xs text-gray-500 dark:text-gray-400">
          遇到问题？联系我们的{' '}
          <Link href="/help" className="text-primary-500 hover:text-primary-600">
            帮助中心
          </Link>
        </p>
      </div>
    </div>
  );
}
