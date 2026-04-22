import axios from 'axios'
import { Faculty, Subject, TimetableEntry } from '../types'

const API_BASE = (import.meta.env.VITE_API_URL as string) || 'http://localhost:4000/api'

const client = axios.create({ baseURL: API_BASE, timeout: 10000 })

export async function getFaculties() { const r = await client.get<Faculty[]>('/faculty'); return r.data }
export async function createFaculty(payload: Partial<Faculty>) { const r = await client.post<Faculty>('/faculty', payload); return r.data }
export async function updateFaculty(id: string, payload: Partial<Faculty>) { const r = await client.put<Faculty>(`/faculty/${id}`, payload); return r.data }
export async function deleteFaculty(id: string) { const r = await client.delete(`/faculty/${id}`); return r.data }

export async function getSubjects() { const r = await client.get<Subject[]>('/subjects'); return r.data }
export async function createSubject(payload: Partial<Subject>) { const r = await client.post<Subject>('/subjects', payload); return r.data }
export async function updateSubject(id: string, payload: Partial<Subject>) { const r = await client.put<Subject>(`/subjects/${id}`, payload); return r.data }
export async function deleteSubject(id: string) { const r = await client.delete(`/subjects/${id}`); return r.data }

export async function generateTimetable(options?: any) { const r = await client.post('/generate', { options }); return r.data }
export async function fetchTimetable() { const r = await client.get<TimetableEntry[]>('/generate'); return r.data }

export async function aiCommand(text: string, apply?: boolean) { const r = await client.post('/ai-command', { text, apply }); return r.data }
