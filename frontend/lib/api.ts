import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';

// API 响应类型
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// 用户类型
export interface User {
  id: string;
  email: string;
  nickname: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

// 认证响应
export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}

// 评估类型
export interface Assessment {
  id: string;
  type: 'PHQ-9' | 'GAD-7' | 'PSS-10';
  score: number;
  severity: string;
  answers: Record<string, number>;
  createdAt: string;
}

// 评估历史
export interface AssessmentHistory {
  assessments: Assessment[];
  trend: {
    date: string;
    score: number;
  }[];
}

// 对话消息
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  emotion?: string;
}

// 对话会话
export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

// CBT 课程
export interface CBTCourse {
  id: string;
  title: string;
  description: string;
  duration: number;
  lessons: CBTLesson[];
  progress: number;
  category: string;
}

export interface CBTLesson {
  id: string;
  title: string;
  content: string;
  exercises: CBTExercise[];
  completed: boolean;
}

export interface CBTExercise {
  id: string;
  type: 'thought_record' | 'behavioral_activation' | 'relaxation';
  title: string;
  description: string;
  completed: boolean;
}

// 用户统计数据
export interface UserStats {
  totalAssessments: number;
  averageScore: number;
  streak: number;
  lastAssessment?: Assessment;
  moodTrend: {
    date: string;
    score: number;
  }[];
}

// API 客户端类
class ApiClient {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // 请求拦截器 - 添加认证 token
    this.client.interceptors.request.use(
      (config) => {
        if (typeof window !== 'undefined') {
          const token = localStorage.getItem('token');
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // 响应拦截器 - 处理错误
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Token 过期，尝试刷新
          if (typeof window !== 'undefined') {
            const refreshToken = localStorage.getItem('refreshToken');
            if (refreshToken) {
              try {
                const response = await axios.post(`${this.baseURL}/auth/refresh`, {
                  refreshToken,
                });
                const { token } = response.data.data;
                localStorage.setItem('token', token);
                // 重试原请求
                if (error.config) {
                  error.config.headers.Authorization = `Bearer ${token}`;
                  return this.client.request(error.config);
                }
              } catch {
                // 刷新失败，清除登录状态
                localStorage.removeItem('token');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('user');
                window.location.href = '/login';
              }
            } else {
              window.location.href = '/login';
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // 通用请求方法
  private async request<T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> {
    try {
      const response = await this.client.request<ApiResponse<T>>(config);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        return {
          success: false,
          error: error.response?.data?.message || error.message,
        };
      }
      return {
        success: false,
        error: 'Unknown error occurred',
      };
    }
  }

  // 认证相关
  async login(email: string, password: string): Promise<ApiResponse<AuthResponse>> {
    return this.request<AuthResponse>({
      method: 'POST',
      url: '/auth/login',
      data: { email, password },
    });
  }

  async register(email: string, username: string, password: string): Promise<ApiResponse<AuthResponse>> {
    return this.request<AuthResponse>({
      method: 'POST',
      url: '/auth/register',
      data: { email, nickname: username, password },
    });
  }

  async logout(): Promise<ApiResponse> {
    return this.request({
      method: 'POST',
      url: '/auth/logout',
    });
  }

  async getProfile(): Promise<ApiResponse<User>> {
    return this.request<User>({
      method: 'GET',
      url: '/auth/profile',
    });
  }

  async updateProfile(data: Partial<User>): Promise<ApiResponse<User>> {
    return this.request<User>({
      method: 'PUT',
      url: '/auth/profile',
      data,
    });
  }

  // 评估相关
  async submitAssessment(
    type: 'PHQ-9' | 'GAD-7' | 'PSS-10',
    answers: Record<string, number>
  ): Promise<ApiResponse<Assessment>> {
    return this.request<Assessment>({
      method: 'POST',
      url: '/assessments',
      data: { type, answers },
    });
  }

  async getAssessmentHistory(type?: string): Promise<ApiResponse<AssessmentHistory>> {
    return this.request<AssessmentHistory>({
      method: 'GET',
      url: '/assessments/history',
      params: { type },
    });
  }

  async getAssessment(id: string): Promise<ApiResponse<Assessment>> {
    return this.request<Assessment>({
      method: 'GET',
      url: `/assessments/${id}`,
    });
  }

  // 对话相关
  async sendMessage(sessionId: string | null, message: string): Promise<ApiResponse<ChatMessage>> {
    return this.request<ChatMessage>({
      method: 'POST',
      url: '/chat/message',
      data: { sessionId, message },
    });
  }

  async getChatSessions(): Promise<ApiResponse<ChatSession[]>> {
    return this.request<ChatSession[]>({
      method: 'GET',
      url: '/chat/sessions',
    });
  }

  async getChatSession(sessionId: string): Promise<ApiResponse<ChatSession>> {
    return this.request<ChatSession>({
      method: 'GET',
      url: `/chat/sessions/${sessionId}`,
    });
  }

  async deleteChatSession(sessionId: string): Promise<ApiResponse> {
    return this.request({
      method: 'DELETE',
      url: `/chat/sessions/${sessionId}`,
    });
  }

  // CBT 课程相关
  async getCourses(): Promise<ApiResponse<CBTCourse[]>> {
    return this.request<CBTCourse[]>({
      method: 'GET',
      url: '/cbt/courses',
    });
  }

  async getCourse(courseId: string): Promise<ApiResponse<CBTCourse>> {
    return this.request<CBTCourse>({
      method: 'GET',
      url: `/cbt/courses/${courseId}`,
    });
  }

  async completeLesson(courseId: string, lessonId: string): Promise<ApiResponse<CBTCourse>> {
    return this.request<CBTCourse>({
      method: 'POST',
      url: `/cbt/courses/${courseId}/lessons/${lessonId}/complete`,
    });
  }

  async submitExercise(
    courseId: string,
    lessonId: string,
    exerciseId: string,
    data: Record<string, unknown>
  ): Promise<ApiResponse<CBTExercise>> {
    return this.request<CBTExercise>({
      method: 'POST',
      url: `/cbt/courses/${courseId}/lessons/${lessonId}/exercises/${exerciseId}`,
      data,
    });
  }

  // 用户统计
  async getUserStats(): Promise<ApiResponse<UserStats>> {
    return this.request<UserStats>({
      method: 'GET',
      url: '/users/stats',
    });
  }
}

// 导出单例实例
export const api = new ApiClient();
export default api;