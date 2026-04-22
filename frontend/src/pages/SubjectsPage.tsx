import React, { useEffect } from 'react'
import SubjectForm from '../components/SubjectForm'
import { useStore } from '../store/useStore'

export default function SubjectsPage(){
  const subjects = useStore(s => s.subjects)
  const fetchAll = useStore(s => s.fetchAll)

  useEffect(()=>{ fetchAll() }, [])

  return (
    <div className="space-y-4">
      <SubjectForm />
      <div className="card p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Subjects</h3>
        <ul className="space-y-2">
          {subjects.map(s => (
            <li key={(s as any)._id} className="p-2 border rounded flex justify-between items-center">
              <div>
                <div className="font-semibold">{s.name}</div>
                <div className="text-sm text-gray-500">Hours/week: {s.hoursPerWeek}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
