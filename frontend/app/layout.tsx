import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'MindEase - AI心理健康平台',
  description: '心晴 MindEase - 您的AI心理健康助手，提供专业的心理评估、CBT课程和情感支持',
  keywords: ['心理健康', 'AI', '心理咨询', 'CBT', '抑郁', '焦虑', 'PHQ-9', 'GAD-7'],
  authors: [{ name: 'MindEase Team' }],
  viewport: 'width=device-width, initial-scale=1',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0ea5e9' },
    { media: '(prefers-color-scheme: dark)', color: '#0284c7' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="min-h-screen bg-gray-50 dark:bg-gray-900 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}