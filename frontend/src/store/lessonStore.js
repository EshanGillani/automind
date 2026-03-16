/**
 * Lesson store (Zustand)
 * Manages lesson list, active lesson, and quiz state.
 */
import { create } from "zustand";
import api from "@/lib/api";

const useLessonStore = create((set, get) => ({
  lessons:       [],
  activeLesson:  null,
  isLoading:     false,
  error:         null,

  // Quiz state
  currentQuestionIdx: 0,
  answers:            {},   // { [questionId]: [optionId, ...] }
  quizResult:         null,

  async fetchLessons(filters = {}) {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get("/lessons", { params: filters });
      set({ lessons: data.lessons, isLoading: false });
    } catch (err) {
      set({ error: err.response?.data?.error ?? "Failed to load lessons", isLoading: false });
    }
  },

  async fetchLesson(id) {
    set({ isLoading: true, activeLesson: null, error: null, quizResult: null, answers: {}, currentQuestionIdx: 0 });
    try {
      const { data } = await api.get(`/lessons/${id}`);
      set({ activeLesson: data, isLoading: false });
    } catch (err) {
      set({ error: err.response?.data?.error ?? "Lesson not found", isLoading: false });
    }
  },

  async saveProgress(lessonId, currentStep) {
    await api.post(`/lessons/${lessonId}/progress`, { currentStep }).catch(() => {});
  },

  // ── Quiz helpers ─────────────────────────────────────────────────────────────

  setAnswer(questionId, optionIds) {
    set((state) => ({ answers: { ...state.answers, [questionId]: optionIds } }));
  },

  nextQuestion() {
    set((state) => ({ currentQuestionIdx: state.currentQuestionIdx + 1 }));
  },

  async submitQuiz(lessonId, timeTakenSecs) {
    const { answers } = get();
    const payload = Object.entries(answers).map(([questionId, selectedOptions]) => ({
      questionId, selectedOptions,
    }));
    const { data } = await api.post(`/quiz/${lessonId}/grade`, { answers: payload, timeTakenSecs });
    set({ quizResult: data });
    return data;
  },

  resetQuiz() {
    set({ currentQuestionIdx: 0, answers: {}, quizResult: null });
  },
}));

export default useLessonStore;
