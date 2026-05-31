'use client';

import React, { useState } from 'react';
import { useAssessmentStore } from '@/lib/store';
import { api } from '@/lib/api';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';

// PHQ-9 量表问题
const PHQ9_QUESTIONS = [
  { id: 'q1', text: '做事时提不起劲或没有兴趣' },
  { id: 'q2', text: '感到心情低落、沮丧或绝望' },
  { id: 'q3', text: '入睡困难、易醒或睡眠过多' },
  { id: 'q4', text: '感觉疲倦或没有活力' },
  { id: 'q5', text: '食欲不振或吃得太多' },
  { id: 'q6', text: '觉得自己很糟，或觉得自己很失败，让自己或家人失望' },
  { id: 'q7', text: '对事物专注有困难，例如阅读报纸或看电视时' },
  { id: 'q8', text: '动作或说话速度缓慢到别人可以察觉，或相反——烦躁或坐立不安、动来动去' },
  { id: 'q9', text: '有不如死掉或用某种方式伤害自己的念头' },
];

// GAD-7 量表问题
const GAD7_QUESTIONS = [
  { id: 'q1', text: '感到紧张、焦虑或急切' },
  { id: 'q2', text: '不能控制或停止担忧' },
  { id: 'q3', text: '对各种各样的事情担忧过多' },
  { id: 'q4', text: '难以放松' },
  { id: 'q5', text: '由于不安而无法静坐' },
  { id: 'q6', text: '变得容易烦恼或急躁' },
  { id: 'q7', text: '感到害怕，似乎会发生可怕的事情' },
];

// 选项
const OPTIONS = [
  { value: 0, label: '完全不会', description: '在过去两周内，这种情况从未发生' },
  { value: 1, label: '好几天', description: '在过去两周内，有几天出现这种情况' },
  { value: 2, label: '一半以上的天数', description: '在过去两周内，超过一半的天数有此情况' },
  { value: 3, label: '几乎每天', description: '在过去两周内，几乎每天都有此情况' },
];

interface AssessmentFormProps {
  type: 'PHQ-9' | 'GAD-7';
  onComplete?: (result: { score: number; severity: string }) => void;
}

export default function AssessmentForm({ type, onComplete }: AssessmentFormProps) {
  const questions = type === 'PHQ-9' ? PHQ9_QUESTIONS : GAD7_QUESTIONS;
  const { currentAssessment, setAnswer, setCurrentQuestion, resetAssessment, setIsSubmitting, isSubmitting } = useAssessmentStore();
  const [error, setError] = useState<string | null>(null);

  const currentIndex = currentAssessment.currentQuestion;
  const currentQuestion = questions[currentIndex];
  const answers = currentAssessment.answers;
  const answeredCount = Object.keys(answers).length;
  const progress = (answeredCount / questions.length) * 100;

  // 计算总分
  const calculateScore = () => {
    return Object.values(answers).reduce((sum, value) => sum + value, 0);
  };

  // 获取严重程度
  const getSeverity = (score: number): string => {
    if (type === 'PHQ-9') {
      if (score <= 4) return '正常';
      if (score <= 9) return '轻度抑郁';
      if (score <= 14) return '中度抑郁';
      if (score <= 19) return '中重度抑郁';
      return '重度抑郁';
    } else {
      if (score <= 4) return '正常';
      if (score <= 9) return '轻度焦虑';
      if (score <= 14) return '中度焦虑';
      return '重度焦虑';
    }
  };

  // 处理选项选择
  const handleSelect = (value: number) => {
    setAnswer(currentQuestion.id, value);
    setError(null);
  };

  // 下一个问题
  const handleNext = () => {
    if (answers[currentQuestion.id] === undefined) {
      setError('请选择一个选项');
      return;
    }

    if (currentIndex < questions.length - 1) {
      setCurrentQuestion(currentIndex + 1);
    }
  };

  // 上一个问题
  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentQuestion(currentIndex - 1);
    }
  };

  // 提交评估
  const handleSubmit = async () => {
    if (answers[currentQuestion.id] === undefined) {
      setError('请选择一个选项');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await api.submitAssessment(type, answers);
      
      if (response.success && response.data) {
        const score = response.data.score;
        const severity = getSeverity(score);
        
        if (onComplete) {
          onComplete({ score, severity });
        }
        
        resetAssessment();
      } else {
        setError(response.error || '提交失败，请重试');
      }
    } catch (err) {
      setError('提交过程中发生错误，请重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* 进度条 */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
            问题 {currentIndex + 1} / {questions.length}
          </span>
          <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
            {Math.round(progress)}% 完成
          </span>
        </div>
        <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary-500 to-secondary-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* 问题卡片 */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 md:p-8 mb-6">
        {/* 量表标题 */}
        <div className="mb-6">
          <span className="inline-block px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm font-medium rounded-full mb-3">
            {type === 'PHQ-9' ? 'PHQ-9 抑郁量表' : 'GAD-7 焦虑量表'}
          </span>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white leading-relaxed">
            在过去两周内，您有多频繁受到以下问题困扰？
          </h2>
        </div>

        {/* 当前问题 */}
        <div className="mb-8">
          <p className="text-lg md:text-xl text-gray-700 dark:text-gray-300 font-medium">
            {currentIndex + 1}. {currentQuestion.text}
          </p>
        </div>

        {/* 选项 */}
        <div className="space-y-3">
          {OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => handleSelect(option.value)}
              className={`
                w-full text-left p-4 rounded-xl border-2 transition-all duration-200
                ${
                  answers[currentQuestion.id] === option.value
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-600'
                }
              `}
            >
              <div className="flex items-start space-x-3">
                <div
                  className={`
                    w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5
                    ${
                      answers[currentQuestion.id] === option.value
                        ? 'border-primary-500 bg-primary-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }
                  `}
                >
                  {answers[currentQuestion.id] === option.value && (
                    <Check size={12} className="text-white" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{option.label}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    {option.description}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="mt-4 flex items-center space-x-2 text-red-500">
            <AlertCircle size={16} />
            <span className="text-sm">{error}</span>
          </div>
        )}
      </div>

      {/* 导航按钮 */}
      <div className="flex justify-between items-center">
        <button
          onClick={handlePrevious}
          disabled={currentIndex === 0}
          className={`
            flex items-center space-x-2 px-4 py-2.5 rounded-lg font-medium transition-colors
            ${
              currentIndex === 0
                ? 'text-gray-400 cursor-not-allowed'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }
          `}
        >
          <ChevronLeft size={20} />
          <span>上一题</span>
        </button>

        {currentIndex < questions.length - 1 ? (
          <button
            onClick={handleNext}
            className="flex items-center space-x-2 px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-lg font-medium transition-colors"
          >
            <span>下一题</span>
            <ChevronRight size={20} />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center space-x-2 px-6 py-2.5 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 text-white rounded-lg font-medium transition-all disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                <span>提交中...</span>
              </>
            ) : (
              <>
                <Check size={20} />
                <span>提交评估</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* 问题导航点 */}
      <div className="mt-8 flex justify-center space-x-2">
        {questions.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentQuestion(index)}
            className={`
              w-2.5 h-2.5 rounded-full transition-all
              ${
                index === currentIndex
                  ? 'bg-primary-500 scale-125'
                  : answers[questions[index].id] !== undefined
                  ? 'bg-primary-300 dark:bg-primary-600'
                  : 'bg-gray-300 dark:bg-gray-600'
              }
            `}
          />
        ))}
      </div>
    </div>
  );
}