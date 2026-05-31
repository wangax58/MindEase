import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: '服务条款 - MindEase',
  description: 'MindEase 心晴心理健康平台服务条款',
};

export default function TermsPage() {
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
          服务条款
        </h1>

        <div className="prose dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              1. 服务说明
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              MindEase（心晴）是一个专注于心理健康的AI辅助平台，提供心理评估、情绪分析、AI对话支持等服务。我们的目标是帮助用户更好地了解和管理自己的心理健康状态。
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              2. 用户责任
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              用户应确保所提供的个人信息真实、准确，并对自己的账户安全负责。用户同意不会利用本服务从事任何违法活动，并尊重其他用户和服务提供者。
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              3. 免责声明
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              MindEase提供的AI辅助服务仅供参考和辅助支持，不能替代专业的心理咨询或医疗服务。如有严重的心理困扰或危机情况，请及时寻求专业帮助或拨打心理危机干预热线。
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              4. 隐私保护
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              我们高度重视用户的隐私保护，详细说明请参阅《隐私政策》。您的个人信息和心理健康数据将受到严格保护，仅用于提供服务的目的。
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              5. 服务变更
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              我们保留随时修改或中断服务的权利，并会提前通知用户。如有重大变更，我们将通过合理方式告知并征求意见。
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              6. 联系我们
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              如您对服务条款有任何疑问，请通过以下方式联系我们：
              <br />
              邮箱：support@mindease.com
              <br />
              电话：400-123-4567
            </p>
          </section>

          <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              最后更新日期：2024年1月1日
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
