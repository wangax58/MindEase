'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useCBTStore } from '@/lib/store';
import { api, CBTCourse, CBTLesson } from '@/lib/api';
import {
  BookOpen,
  Clock,
  Target,
  Award,
  ChevronRight,
  ChevronDown,
  Play,
  CheckCircle,
  Loader2,
  Brain,
  Heart,
  Lightbulb,
  Activity,
} from 'lucide-react';

// 课程详情组件
function CourseDetail({ course: initialCourse }: { course: CBTCourse }) {
  const [course, setCourse] = useState(initialCourse);
  const [expandedLesson, setExpandedLesson] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // 完成课程
  const handleCompleteLesson = async (lessonId: string) => {
    setIsLoading(true);
    try {
      const response = await api.completeLesson(course.id, lessonId);
      if (response.success && response.data) {
        setCourse(response.data);
      }
    } catch (error) {
      console.error('Failed to complete lesson:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      {/* 课程头部 */}
      <div className="card p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <span className="inline-block px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm font-medium rounded-full mb-3">
              {course.category}
            </span>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {course.title}
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mb-4">{course.description}</p>
            <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
              <span className="flex items-center space-x-1">
                <Clock size={16} />
                <span>{course.duration} 分钟</span>
              </span>
              <span className="flex items-center space-x-1">
                <Target size={16} />
                <span>{course.lessons.length} 个章节</span>
              </span>
              <span className="flex items-center space-x-1">
                <Award size={16} />
                <span>{course.progress}% 完成</span>
              </span>
            </div>
          </div>
          {/* 进度圆环 */}
          <div className="relative w-20 h-20">
            <svg className="w-20 h-20 transform -rotate-90">
              <circle
                cx="40"
                cy="40"
                r="36"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                className="text-gray-200 dark:text-gray-700"
              />
              <circle
                cx="40"
                cy="40"
                r="36"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                strokeDasharray={`${course.progress * 2.26} 226`}
                className="text-primary-500"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-bold text-gray-900 dark:text-white">{course.progress}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* 课程章节 */}
      <div className="space-y-4">
        {course.lessons.map((lesson, index) => (
          <div key={lesson.id} className="card">
            <button
              onClick={() => setExpandedLesson(expandedLesson === lesson.id ? null : lesson.id)}
              className="w-full p-4 flex items-center justify-between"
            >
              <div className="flex items-center space-x-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  lesson.completed
                    ? 'bg-green-100 dark:bg-green-900/30'
                    : 'bg-gray-100 dark:bg-gray-700'
                }`}>
                  {lesson.completed ? (
                    <CheckCircle size={20} className="text-green-500" />
                  ) : (
                    <span className="text-gray-500 dark:text-gray-400 font-medium">{index + 1}</span>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">{lesson.title}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {lesson.exercises.length} 个练习
                  </p>
                </div>
              </div>
              <ChevronDown
                size={20}
                className={`text-gray-400 transition-transform ${
                  expandedLesson === lesson.id ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* 章节内容 */}
            {expandedLesson === lesson.id && (
              <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700">
                <div className="pt-4 mb-4">
                  <p className="text-gray-600 dark:text-gray-300">{lesson.content}</p>
                </div>

                {/* 练习列表 */}
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">练习</h4>
                  {lesson.exercises.map((exercise) => (
                    <div
                      key={exercise.id}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          exercise.completed
                            ? 'bg-green-100 dark:bg-green-900/30'
                            : 'bg-primary-100 dark:bg-primary-900/30'
                        }`}>
                          {exercise.type === 'thought_record' ? (
                            <Brain size={16} className={exercise.completed ? 'text-green-500' : 'text-primary-500'} />
                          ) : exercise.type === 'behavioral_activation' ? (
                            <Activity size={16} className={exercise.completed ? 'text-green-500' : 'text-primary-500'} />
                          ) : (
                            <Heart size={16} className={exercise.completed ? 'text-green-500' : 'text-primary-500'} />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white text-sm">{exercise.title}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{exercise.description}</p>
                        </div>
                      </div>
                      {!exercise.completed && (
                        <button
                          onClick={() => handleCompleteLesson(lesson.id)}
                          disabled={isLoading}
                          className="px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                        >
                          {isLoading ? <Loader2 size={14} className="animate-spin" /> : '开始'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* 完成按钮 */}
                {!lesson.completed && (
                  <button
                    onClick={() => handleCompleteLesson(lesson.id)}
                    disabled={isLoading}
                    className="mt-4 w-full py-3 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
                  >
                    {isLoading ? (
                      <Loader2 size={20} className="animate-spin" />
                    ) : (
                      <>
                        <CheckCircle size={20} />
                        <span>完成本章节</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CBTPage() {
  const { courses, setCourses, currentCourse, setCurrentCourse } = useCBTStore();
  const [isLoading, setIsLoading] = useState(false);

  // 加载课程列表
  useEffect(() => {
    const loadCourses = async () => {
      setIsLoading(true);
      try {
        const response = await api.getCourses();
        if (response.success && response.data) {
          setCourses(response.data);
        }
      } catch (error) {
        console.error('Failed to load courses:', error);
        // 使用模拟数据
        setCourses(mockCourses);
      } finally {
        setIsLoading(false);
      }
    };

    loadCourses();
  }, [setCourses]);

  // 模拟课程数据
  const mockCourses: CBTCourse[] = [
    {
      id: '1',
      title: '认知重构基础',
      description: '学习识别和改变负面思维模式，建立更健康的认知方式',
      duration: 45,
      lessons: [
        {
          id: 'l1',
          title: '认识认知扭曲',
          content: '认知扭曲是我们思维中的常见偏差，包括过度概括、黑白思维、灾难化等。了解这些扭曲有助于我们识别并改变它们。',
          exercises: [
            { id: 'e1', type: 'thought_record', title: '思维记录练习', description: '记录今天的负面想法', completed: false },
          ],
          completed: false,
        },
        {
          id: 'l2',
          title: '挑战负面想法',
          content: '学会质疑和挑战负面想法，寻找证据支持或反驳这些想法，建立更平衡的观点。',
          exercises: [
            { id: 'e2', type: 'thought_record', title: '证据分析练习', description: '分析负面想法的证据', completed: false },
          ],
          completed: false,
        },
      ],
      progress: 0,
      category: '认知技巧',
    },
    {
      id: '2',
      title: '情绪管理技巧',
      description: '学习有效管理情绪的方法，包括情绪识别、接纳和调节',
      duration: 60,
      lessons: [
        {
          id: 'l3',
          title: '情绪识别',
          content: '学会准确识别自己的情绪状态，了解情绪的触发因素和表现形式。',
          exercises: [
            { id: 'e3', type: 'thought_record', title: '情绪日记', description: '记录今天的情绪变化', completed: false },
          ],
          completed: false,
        },
        {
          id: 'l4',
          title: '放松技巧',
          content: '学习各种放松技巧，包括深呼吸、渐进性肌肉放松、冥想等。',
          exercises: [
            { id: 'e4', type: 'relaxation', title: '深呼吸练习', description: '进行5分钟深呼吸练习', completed: false },
          ],
          completed: false,
        },
      ],
      progress: 0,
      category: '情绪调节',
    },
    {
      id: '3',
      title: '压力应对策略',
      description: '学习应对生活压力的有效策略，提升心理韧性',
      duration: 50,
      lessons: [
        {
          id: 'l5',
          title: '压力来源分析',
          content: '识别生活中的主要压力来源，了解压力对身心的影响。',
          exercises: [
            { id: 'e5', type: 'thought_record', title: '压力清单', description: '列出主要压力来源', completed: false },
          ],
          completed: false,
        },
        {
          id: 'l6',
          title: '行为激活',
          content: '通过积极的行为改变来应对压力，建立健康的生活习惯。',
          exercises: [
            { id: 'e6', type: 'behavioral_activation', title: '活动计划', description: '制定本周活动计划', completed: false },
          ],
          completed: false,
        },
      ],
      progress: 0,
      category: '压力管理',
    },
  ];

  // 返回课程列表
  const handleBack = () => {
    setCurrentCourse(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Loader2 size={40} className="animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
            CBT 认知行为疗法课程
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            通过系统学习，提升心理健康技能
          </p>
        </div>

        {currentCourse ? (
          // 显示课程详情
          <div>
            <button
              onClick={handleBack}
              className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-primary-500 mb-6"
            >
              <ChevronRight size={20} className="rotate-180" />
              <span>返回课程列表</span>
            </button>
            <CourseDetail course={currentCourse} />
          </div>
        ) : (
          // 显示课程列表
          <div>
            {/* 课程介绍 */}
            <div className="card p-6 mb-8 bg-gradient-to-r from-primary-50 to-secondary-50 dark:from-primary-900/20 dark:to-secondary-900/20">
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
                  <Lightbulb size={24} className="text-primary-500" />
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900 dark:text-white mb-2">
                    什么是认知行为疗法 (CBT)?
                  </h2>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">
                    认知行为疗法是一种经过科学验证的心理治疗方法，通过改变负面思维模式和行为习惯，
                    帮助您更好地应对情绪问题和生活挑战。我们的课程将引导您逐步掌握这些技能。
                  </p>
                </div>
              </div>
            </div>

            {/* 课程列表 */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(courses.length > 0 ? courses : mockCourses).map((course) => (
                <button
                  key={course.id}
                  onClick={() => setCurrentCourse(course)}
                  className="card p-6 hover:shadow-lg transition-all group text-left"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-block px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-medium rounded-full">
                      {course.category}
                    </span>
                    <span className="text-sm text-primary-500 font-medium">{course.progress}%</span>
                  </div>
                  <div className="w-14 h-14 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <BookOpen size={28} className="text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    {course.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">
                    {course.description}
                  </p>
                  <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                    <span className="flex items-center space-x-1">
                      <Clock size={14} />
                      <span>{course.duration} 分钟</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Target size={14} />
                      <span>{course.lessons.length} 章节</span>
                    </span>
                  </div>
                  {/* 进度条 */}
                  <div className="mt-4 w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                    <div
                      className="h-full bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full transition-all"
                      style={{ width: `${course.progress}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>

            {/* 学习建议 */}
            <div className="mt-8 card p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                学习建议
              </h2>
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mt-0.5">
                    <span className="text-primary-500 text-xs font-bold">1</span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-300">
                    建议每天学习一个章节，保持稳定的学习节奏
                  </p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mt-0.5">
                    <span className="text-primary-500 text-xs font-bold">2</span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-300">
                    完成每个练习，将所学应用到日常生活中
                  </p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mt-0.5">
                    <span className="text-primary-500 text-xs font-bold">3</span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-300">
                    遇到困难时，可以通过 AI 对话获取支持和指导
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}