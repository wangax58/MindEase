import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { User, Assessment, ChatSession, ChatMessage, CBTCourse } from './api';

// ==================== 用户状态 ====================
interface UserState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setToken: (token) => set({ token }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
    }),
    {
      name: 'mindease-user',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// ==================== UI 状态 ====================
interface UIState {
  sidebarOpen: boolean;
  darkMode: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleDarkMode: () => void;
  setDarkMode: (dark: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      darkMode: false,
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
      setDarkMode: (dark) => set({ darkMode: dark }),
    }),
    {
      name: 'mindease-ui',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ darkMode: state.darkMode }),
    }
  )
);

// ==================== 评估状态 ====================
interface AssessmentState {
  currentAssessment: {
    type: 'PHQ-9' | 'GAD-7' | 'PSS-10' | null;
    answers: Record<string, number>;
    currentQuestion: number;
  };
  assessmentHistory: Assessment[];
  isSubmitting: boolean;
  setAssessmentType: (type: 'PHQ-9' | 'GAD-7' | 'PSS-10') => void;
  setAnswer: (questionId: string, value: number) => void;
  setCurrentQuestion: (index: number) => void;
  resetAssessment: () => void;
  setAssessmentHistory: (assessments: Assessment[]) => void;
  addAssessment: (assessment: Assessment) => void;
  setIsSubmitting: (submitting: boolean) => void;
}

export const useAssessmentStore = create<AssessmentState>((set) => ({
  currentAssessment: {
    type: null,
    answers: {},
    currentQuestion: 0,
  },
  assessmentHistory: [],
  isSubmitting: false,
  setAssessmentType: (type) =>
    set((state) => ({
      currentAssessment: { ...state.currentAssessment, type },
    })),
  setAnswer: (questionId, value) =>
    set((state) => ({
      currentAssessment: {
        ...state.currentAssessment,
        answers: { ...state.currentAssessment.answers, [questionId]: value },
      },
    })),
  setCurrentQuestion: (index) =>
    set((state) => ({
      currentAssessment: { ...state.currentAssessment, currentQuestion: index },
    })),
  resetAssessment: () =>
    set({
      currentAssessment: {
        type: null,
        answers: {},
        currentQuestion: 0,
      },
    }),
  setAssessmentHistory: (assessments) => set({ assessmentHistory: assessments }),
  addAssessment: (assessment) =>
    set((state) => ({
      assessmentHistory: [assessment, ...state.assessmentHistory],
    })),
  setIsSubmitting: (submitting) => set({ isSubmitting: submitting }),
}));

// ==================== 对话状态 ====================
interface ChatState {
  currentSession: ChatSession | null;
  sessions: ChatSession[];
  messages: ChatMessage[];
  isLoading: boolean;
  setCurrentSession: (session: ChatSession | null) => void;
  setSessions: (sessions: ChatSession[]) => void;
  addSession: (session: ChatSession) => void;
  removeSession: (sessionId: string) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  setIsLoading: (loading: boolean) => void;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  currentSession: null,
  sessions: [],
  messages: [],
  isLoading: false,
  setCurrentSession: (session) => set({ currentSession: session }),
  setSessions: (sessions) => set({ sessions }),
  addSession: (session) =>
    set((state) => ({
      sessions: [session, ...state.sessions],
    })),
  removeSession: (sessionId) =>
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== sessionId),
      currentSession:
        state.currentSession?.id === sessionId ? null : state.currentSession,
    })),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),
  setIsLoading: (isLoading) => set({ isLoading }),
  clearMessages: () => set({ messages: [] }),
}));

// ==================== CBT 课程状态 ====================
interface CBTState {
  courses: CBTCourse[];
  currentCourse: CBTCourse | null;
  enrolledCourses: string[];
  setCourses: (courses: CBTCourse[]) => void;
  setCurrentCourse: (course: CBTCourse | null) => void;
  updateCourseProgress: (courseId: string, progress: number) => void;
  enrollCourse: (courseId: string) => void;
  unenrollCourse: (courseId: string) => void;
}

export const useCBTStore = create<CBTState>()(
  persist(
    (set) => ({
      courses: [],
      currentCourse: null,
      enrolledCourses: [],
      setCourses: (courses) => set({ courses }),
      setCurrentCourse: (course) => set({ currentCourse: course }),
      updateCourseProgress: (courseId, progress) =>
        set((state) => ({
          courses: state.courses.map((c) =>
            c.id === courseId ? { ...c, progress } : c
          ),
        })),
      enrollCourse: (courseId) =>
        set((state) => ({
          enrolledCourses: [...state.enrolledCourses, courseId],
        })),
      unenrollCourse: (courseId) =>
        set((state) => ({
          enrolledCourses: state.enrolledCourses.filter((id) => id !== courseId),
        })),
    }),
    {
      name: 'mindease-cbt',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ enrolledCourses: state.enrolledCourses }),
    }
  )
);

// ==================== 通知状态 ====================
interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

interface NotificationState {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  addNotification: (notification) => {
    const id = Date.now().toString();
    set((state) => ({
      notifications: [...state.notifications, { ...notification, id }],
    }));
    // 自动移除
    if (notification.duration !== 0) {
      setTimeout(() => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      }, notification.duration || 5000);
    }
  },
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
  clearNotifications: () => set({ notifications: [] }),
}));