import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: '隐私政策 - MindEase',
  description: 'MindEase 心晴心理健康平台隐私政策',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link
          href="/register"
          className="inline-flex items-center text-primary-500 hover:text-primary-600 mb-8"
        >
          <ArrowLeft size={20} className="mr-2" />
          返回注册
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          隐私政策
        </h1>

        <div className="prose dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              1. 信息收集
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              我们收集的信息包括：
            </p>
            <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 space-y-2 mt-4">
              <li>账户信息：邮箱、用户名等注册信息</li>
              <li>健康数据：心理评估结果、情绪记录等用户主动提交的数据</li>
              <li>使用数据：访问记录、功能使用情况等</li>
              <li>设备信息：浏览器类型、IP地址等技术信息</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              2. 信息使用
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              我们使用收集的信息用于：
            </p>
            <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 space-y-2 mt-4">
              <li>提供和优化个性化心理健康服务</li>
              <li>进行心理状态分析和趋势跟踪</li>
              <li>改进平台功能和用户体验</li>
              <li>发送服务通知和重要更新</li>
              <li>保护用户和平台的安全</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              3. 信息保护
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              我们采取多重措施保护您的信息安全：
            </p>
            <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 space-y-2 mt-4">
              <li>数据加密：所有传输数据使用HTTPS加密</li>
              <li>访问控制：严格限制员工访问用户数据</li>
              <li>安全审计：定期进行安全漏洞扫描和修复</li>
              <li>数据备份：定期备份重要数据防止丢失</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              4. 信息共享
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              我们承诺不会出售您的个人信息。在以下情况下，我们可能共享信息：
            </p>
            <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 space-y-2 mt-4">
              <li>获得您的明确同意</li>
              <li>法律法规要求</li>
              <li>保护平台和用户的合法权益</li>
              <li>与可信的服务提供商合作（需签订保密协议）</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              5. 用户权利
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              您对自己的个人信息享有以下权利：
            </p>
            <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 space-y-2 mt-4">
              <li>访问权：查看您的个人信息</li>
              <li>更正权：更正不准确的个人信息</li>
              <li>删除权：请求删除您的账户和个人信息</li>
              <li>导出权：导出您的数据</li>
              <li>撤回同意：随时撤回您的同意</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              6. 心理健康数据特别说明
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              您的心理健康数据属于敏感信息，我们给予特别保护：
            </p>
            <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 space-y-2 mt-4">
              <li>默认情况下完全加密存储</li>
              <li>仅在必要时用于提供服务</li>
              <li>不会用于商业广告或推荐</li>
              <li>危机情况下按法律要求响应</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              7. Cookie政策
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              我们使用Cookie和类似技术来改善用户体验。您可以通过浏览器设置管理Cookie偏好。
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              8. 联系我们
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              如您对隐私政策有任何疑问或建议，请联系我们：
              <br />
              邮箱：privacy@mindease.com
              <br />
              数据保护官：dpo@mindease.com
            </p>
          </section>

          <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              最后更新日期：2024年1月1日
              <br />
              如有重大变更，我们将提前通知您。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
