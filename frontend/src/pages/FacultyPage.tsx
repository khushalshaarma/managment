import React, { useEffect, useState } from 'react'
import FacultyForm from '../components/FacultyForm'
import { useStore } from '../store/useStore'
import * as api from '../api/api'

export default function FacultyPage(){
  const faculties = useStore(s => s.faculties)
  const subjects = useStore(s => s.subjects)
  const fetchAll = useStore(s => s.fetchAll)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editMax, setEditMax] = useState(20)
  const [editSelected, setEditSelected] = useState<string[]>([])

  useEffect(()=>{ fetchAll() }, [])

  function startEdit(f:any){
    setEditingId(f._id)
    setEditName(f.name)
    setEditMax(f.maxHours || 20)
    setEditSelected((f.subjects || []).map((s:any) => (s && s._id) ? s._id : String(s)))
  }

  function toggleSubject(id: string){
    setEditSelected(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id])
  }

  async function saveEdit(){
    if (!editingId) return
    try {
      await api.updateFaculty(editingId, { name: editName, maxHours: editMax, subjects: editSelected })
      await fetchAll()
      setEditingId(null)
    } catch (err) {
      console.error('update faculty', err)
      alert('Failed to update faculty')
    }
  }

  return (
    <div className="space-y-4">
      <FacultyForm />
      <div className="card p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Faculty list</h3>
        <ul className="space-y-2">
          {faculties.map(f => (
            <li key={(f as any)._id} className="p-2 border rounded">
              {editingId === (f as any)._id ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <input value={editName} onChange={e=>setEditName(e.target.value)} className="p-2 border rounded w-full" />
                    <div className="text-sm mt-2">Max hours:</div>
                    <input type="number" value={editMax} onChange={e=>setEditMax(Number(e.target.value))} className="p-2 border rounded w-full" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Assign Subjects</div>
                    <div className="grid grid-cols-2 gap-2 max-h-40 overflow-auto p-2 border rounded">
                      {subjects.map(s => (
                        <label key={s._id} className="inline-flex items-center gap-2">
                          <input type="checkbox" value={s._id} checked={editSelected.includes(s._id)} onChange={()=>toggleSubject(s._id)} />
                          <span className="text-sm">{s.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-2 text-right mt-2 space-x-2">
                    <button onClick={()=>setEditingId(null)} className="px-3 py-2 border rounded">Cancel</button>
                    <button onClick={saveEdit} className="px-3 py-2 bg-primary text-white rounded">Save</button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-semibold">{f.name}</div>
                    <div className="text-sm text-gray-500">Max hours: {f.maxHours}</div>
                    <div className="text-sm text-gray-600">Subjects: {(f.subjects || []).map((s:any)=> s && s.name ? s.name : String(s)).join(', ') || '—'}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={()=>startEdit(f)} className="px-3 py-1 border rounded">Edit</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
