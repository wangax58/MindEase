'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUIStore } from '@/lib/store';
import {
  LayoutDashboard,
  ClipboardList,
  MessageCircle,
  BookOpen,
  User,
  Heart,
  TrendingUp,
  Calendar,
  HelpCircle,
} from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  badge?: number;
}

const navItems: NavItem[] = [
  { name: '仪表盘', href: '/dashboard', icon: LayoutDashboard },
  { name: '心理评估', href: '/assessment', icon: ClipboardList },
  { name: 'AI 对话', href: '/chat', icon: MessageCircle },
  { name: 'CBT 课程', href: '/cbt', icon: BookOpen },
  { name: '个人资料', href: '/profile', icon: User },
];

const quickActions = [
  { name: '情绪追踪', href: '/assessment?type=mood', icon: Heart },
  { name: '成长记录', href: '/assessment?type=trend', icon: TrendingUp },
  { name: '日程安排', href: '/profile/schedule', icon: Calendar },
  { name: '帮助中心', href: '/help', icon: HelpCircle },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen } = useUIStore();

  // 不显示侧边栏的页面
  const hideSidebarRoutes = ['/', '/login', '/register'];
  const shouldHideSidebar = hideSidebarRoutes.includes(pathname);

  if (shouldHideSidebar) {
    return null;
  }

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <>
      {/* 移动端遮罩层 */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* 侧边栏 */}
      <aside
        className={`
          fixed top-16 left-0 z-30 h-[calc(100vh-4rem)] w-64 
          bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700
          transform transition-transform duration-300 ease-in-out
          lg:translate-x-0 lg:static lg:z-auto
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex flex-col h-full">
          {/* 主导航 */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            <div className="mb-4">
              <h2 className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                主菜单
              </h2>
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center space-x-3 px-3 py-2.5 rounded-lg
                    transition-colors duration-200
                    ${
                      active
                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }
                  `}
                >
                  <Icon size={20} className={active ? 'text-primary-500' : ''} />
                  <span className="font-medium">{item.name}</span>
                  {item.badge && (
                    <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* 快捷操作 */}
            <div className="mt-8 mb-4">
              <h2 className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                快捷操作
              </h2>
            </div>
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className="
                    flex items-center space-x-3 px-3 py-2.5 rounded-lg
                    text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700
                    transition-colors duration-200
                  "
                >
                  <Icon size={18} />
                  <span className="text-sm">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* 底部信息 */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            <div className="bg-gradient-to-r from-primary-50 to-secondary-50 dark:from-primary-900/20 dark:to-secondary-900/20 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Heart size={16} className="text-primary-500" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  今日心情
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                记录您的情绪，追踪心理健康变化
              </p>
              <Link
                href="/assessment"
                onClick={() => setSidebarOpen(false)}
                className="block w-full text-center py-2 bg-primary-500 hover:bg-primary-600 text-white text-sm rounded-lg transition-colors"
              >
                开始评估
              </Link>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}