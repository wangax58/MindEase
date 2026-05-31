'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import AssessmentForm from '@/components/AssessmentForm';
import { useAssessmentStore } from '@/lib/store';
import {
  ClipboardList,
  Info,
  ArrowLeft,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Calendar,
} from 'lucide-react';

// 评估结果展示组件
function AssessmentResult({ score, severity, type }: { score: number; severity: string; type: string }) {
  const getRecommendation = () => {
    if (type === 'PHQ-9') {
      if (score <= 4) {
        return '您的心理健康状况良好。继续保持积极的生活方式，定期进行自我评估。';
      }
      if (score <= 9) {
        return '您可能有轻微的抑郁症状。建议尝试我们的CBT课程，学习情绪管理技巧。';
      }
      if (score <= 14) {
        return '您可能有中度抑郁症状。建议寻求专业心理咨询帮助，同时可以尝试我们的AI对话功能获取支持。';
      }
      if (score <= 19) {
        return '您可能有中重度抑郁症状。强烈建议尽快寻求专业心理健康服务。';
      }
      return '您可能有重度抑郁症状。请立即寻求专业心理健康帮助，我们随时为您提供支持。';
    } else {
      if (score <= 4) {
        return '您的焦虑水平正常。继续保持良好的生活习惯，定期进行自我评估。';
      }
      if (score <= 9) {
        return '您可能有轻微的焦虑症状。建议尝试放松练习和我们的CBT课程。';
      }
      if (score <= 14) {
        return '您可能有中度焦虑症状。建议寻求专业心理咨询帮助，同时可以尝试我们的AI对话功能。';
      }
      return '您可能有重度焦虑症状。强烈建议尽快寻求专业心理健康服务。';
    }
  };

  const severityColors: Record<string, string> = {
    '正常': 'text-green-500 bg-green-100 dark:bg-green-900/30',
    '轻度抑郁': 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/30',
    '中度抑郁': 'text-orange-500 bg-orange-100 dark:bg-orange-900/30',
    '中重度抑郁': 'text-red-500 bg-red-100 dark:bg-red-900/30',
    '重度抑郁': 'text-red-600 bg-red-100 dark:bg-red-900/30',
    '轻度焦虑': 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/30',
    '中度焦虑': 'text-orange-500 bg-orange-100 dark:bg-orange-900/30',
    '重度焦虑': 'text-red-500 bg-red-100 dark:bg-red-900/30',
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="card p-8 text-center">
        {/* 结果图标 */}
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${
          score <= 4 ? 'bg-green-100 dark:bg-green-900/30' :
          score <= 9 ? 'bg-yellow-100 dark:bg-yellow-900/30' :
          score <= 14 ? 'bg-orange-100 dark:bg-orange-900/30' :
          'bg-red-100 dark:bg-red-900/30'
        }`}>
          {score <= 4 ? (
            <CheckCircle size={40} className="text-green-500" />
          ) : score <= 14 ? (
            <AlertTriangle size={40} className="text-orange-500" />
          ) : (
            <AlertTriangle size={40} className="text-red-500" />
          )}
        </div>

        {/* 评分 */}
        <div className="mb-4">
          <span className="text-5xl font-bold text-gray-900 dark:text-white">{score}</span>
          <span className="text-2xl text-gray-500 dark:text-gray-400 ml-2">分</span>
        </div>

        {/* 严重程度 */}
        <div className={`inline-block px-4 py-2 rounded-full text-sm font-medium mb-6 ${severityColors[severity]}`}>
          {severity}
        </div>

        {/* 量表类型 */}
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          {type === 'PHQ-9' ? 'PHQ-9 抑郁量表评估结果' : 'GAD-7 焦虑量表评估结果'}
        </p>

        {/* 建议 */}
        <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-6 mb-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">建议</h3>
          <p className="text-gray-600 dark:text-gray-300">{getRecommendation()}</p>
        </div>

        {/* 操作按钮 */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg font-medium transition-colors"
          >
            返回评估
          </button>
          <button
            onClick={() => window.location.href = '/dashboard'}
            className="px-6 py-3 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg font-medium transition-colors"
          >
            查看仪表盘
          </button>
        </div>
      </div>
    </div>
  );
}

function AssessmentContent() {
  const searchParams = useSearchParams();
  const initialType = searchParams.get('type') as 'PHQ-9' | 'GAD-7' | null;
  const [selectedType, setSelectedType] = useState<'PHQ-9' | 'GAD-7' | null>(initialType);
  const [showResult, setShowResult] = useState(false);
  const [result, setResult] = useState<{ score: number; severity: string } | null>(null);
  const { resetAssessment } = useAssessmentStore();

  // 量表选择
  const scales = [
    {
      id: 'PHQ-9',
      name: 'PHQ-9 抑郁量表',
      description: '评估过去两周内的抑郁症状，包括情绪低落、兴趣减退、睡眠问题等',
      questions: 9,
      time: '约5分钟',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      id: 'GAD-7',
      name: 'GAD-7 焦虑量表',
      description: '评估过去两周内的焦虑症状，包括紧张、担忧、难以放松等',
      questions: 7,
      time: '约3分钟',
      color: 'from-purple-500 to-pink-500',
    },
  ];

  // 处理评估完成
  const handleComplete = (data: { score: number; severity: string }) => {
    setResult(data);
    setShowResult(true);
  };

  // 返回选择页面
  const handleBack = () => {
    setSelectedType(null);
    setShowResult(false);
    setResult(null);
    resetAssessment();
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
            心理健康评估
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            使用专业量表评估您的心理健康状况
          </p>
        </div>

        {/* 显示结果 */}
        {showResult && result ? (
          <div>
            <button
              onClick={handleBack}
              className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-primary-500 mb-6"
            >
              <ArrowLeft size={20} />
              <span>返回评估选择</span>
            </button>
            <AssessmentResult
              score={result.score}
              severity={result.severity}
              type={selectedType || 'PHQ-9'}
            />
          </div>
        ) : selectedType ? (
          // 显示评估表单
          <div>
            <button
              onClick={handleBack}
              className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-primary-500 mb-6"
            >
              <ArrowLeft size={20} />
              <span>返回量表选择</span>
            </button>
            <AssessmentForm type={selectedType} onComplete={handleComplete} />
          </div>
        ) : (
          // 显示量表选择
          <div>
            {/* 说明卡片 */}
            <div className="card p-6 mb-8">
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
                  <Info size={24} className="text-primary-500" />
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900 dark:text-white mb-2">
                    关于心理评估
                  </h2>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">
                    我们采用国际公认的心理健康评估量表，帮助您了解当前的心理状态。
                    评估结果仅供参考，如有需要请寻求专业心理健康服务。
                  </p>
                </div>
              </div>
            </div>

            {/* 量表选择 */}
            <div className="grid md:grid-cols-2 gap-6">
              {scales.map((scale) => (
                <button
                  key={scale.id}
                  onClick={() => setSelectedType(scale.id as 'PHQ-9' | 'GAD-7')}
                  className="card p-6 hover:shadow-lg transition-all group text-left"
                >
                  <div className={`w-14 h-14 bg-gradient-to-br ${scale.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                    <ClipboardList size={28} className="text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    {scale.name}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-4">
                    {scale.description}
                  </p>
                  <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                    <span className="flex items-center space-x-1">
                      <TrendingUp size={16} />
                      <span>{scale.questions} 个问题</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Calendar size={16} />
                      <span>{scale.time}</span>
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* 评估历史 */}
            <div className="mt-8">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                评估说明
              </h2>
              <div className="card p-6">
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mt-0.5">
                      <span className="text-green-500 text-xs font-bold">1</span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-300">
                      选择您想要进行的评估量表类型
                    </p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mt-0.5">
                      <span className="text-green-500 text-xs font-bold">2</span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-300">
                      根据过去两周的真实感受回答每个问题
                    </p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mt-0.5">
                      <span className="text-green-500 text-xs font-bold">3</span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-300">
                      完成评估后查看结果和个性化建议
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssessmentPage() {
  return (
    <Suspense fallback={<div>加载中...</div>}>
      <AssessmentContent />
    </Suspense>
  );
}