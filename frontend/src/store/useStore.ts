import create from 'zustand'
import { Faculty, Subject, TimetableEntry } from '../types'
import * as api from '../api/api'

export type AppState = {
  faculties: Faculty[];
  subjects: Subject[];
  timetable: TimetableEntry[];
  dark: boolean;
  loading: boolean;
  toasts: { id: string; text: string; type?: 'info'|'success'|'error' }[];
  fetchAll: () => Promise<void>;
  addFaculty: (f: Partial<Faculty>) => Promise<void>;
  addSubject: (s: Partial<Subject>) => Promise<void>;
  refreshTimetable: () => Promise<void>;
  generateTimetable: () => Promise<void>;
  toggleDark: () => void;
  pushToast: (text: string, type?: 'info'|'success'|'error') => void;
}

export const useStore = create<AppState>((set, get) => ({
  faculties: [],
  subjects: [],
  timetable: [],
  dark: false,
  loading: false,
  toasts: [],
  fetchAll: async () => {
    set({ loading: true });
    try {
      const [fac, sub, tt] = await Promise.all([api.getFaculties(), api.getSubjects(), api.fetchTimetable()]);
      set({ faculties: fac, subjects: sub, timetable: tt, loading: false });
    } catch (err) {
      set({ loading: false });
      console.error(err);
      get().pushToast('Failed to fetch data', 'error');
    }
  },
  addFaculty: async (payload: Partial<Faculty>) => {
    set({ loading: true });
    try {
      await api.createFaculty(payload as any);
      const fac = await api.getFaculties();
      set({ faculties: fac, loading: false });
      get().pushToast('Faculty added', 'success');
    } catch (err) { set({ loading: false }); console.error(err); get().pushToast('Failed to add faculty', 'error'); }
  },
  addSubject: async (payload: Partial<Subject>) => {
    set({ loading: true });
    try {
      await api.createSubject(payload as any);
      const sub = await api.getSubjects();
      set({ subjects: sub, loading: false });
      get().pushToast('Subject added', 'success');
    } catch (err) { set({ loading: false }); console.error(err); get().pushToast('Failed to add subject', 'error'); }
  },
  refreshTimetable: async () => {
    set({ loading: true });
    try {
      const tt = await api.fetchTimetable();
      set({ timetable: tt, loading: false });
    } catch (err) { set({ loading: false }); console.error(err); get().pushToast('Failed to fetch timetable', 'error'); }
  },
  generateTimetable: async () => {
    // basic pre-checks to avoid backend 400
    if ((get().faculties || []).length === 0 || (get().subjects || []).length === 0) {
      get().pushToast('Add at least one faculty and one subject before generating the timetable', 'error')
      return
    }

    set({ loading: true });
    try {
      const res = await api.generateTimetable();
      if (res?.timetable) set({ timetable: res.timetable });
      set({ loading: false });
      get().pushToast('Timetable generated', 'success');
    } catch (err:any) {
      set({ loading: false });
      let message = 'Failed to generate timetable'
      try { message = err?.response?.data?.error || err?.message || message } catch(e){}
      console.error('generateTimetable error', err);
      get().pushToast(message, 'error');
    }
  },
  toggleDark: () => set(state => ({ dark: !state.dark })),
  pushToast: (text: string, type: 'info'|'success'|'error' = 'info') => {
    const id = String(Date.now())
    set((state:any) => ({ toasts: [...state.toasts, { id, text, type }] }))
    setTimeout(() => {
      set((state:any) => ({ toasts: state.toasts.filter((t:any) => t.id !== id) }))
    }, 3500)
  }
}))
