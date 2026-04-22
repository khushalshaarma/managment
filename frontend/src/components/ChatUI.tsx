import React, { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'
import * as api from '../api/api'

export default function ChatUI(){
  const [analysis, setAnalysis] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const timetable = useStore(s => s.timetable)

  function renderAny(v:any){
    if (v === null || v === undefined) return null
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v)
    try{
      return <pre className="bg-slate-50 p-2 rounded text-sm">{JSON.stringify(v, null, 2)}</pre>
    }catch(e){
      return String(v)
    }
  }

  useEffect(()=>{
    async function runAnalysis(){
      if(!timetable || timetable.length===0) return
      setLoading(true)
      try{
        const res = await api.generateTimetable() // note: backend generate now returns analysis as well when generating
        setAnalysis(res.analysis || null)
      }catch(err){
        setAnalysis({ error: String(err) })
      }
      setLoading(false)
    }
    runAnalysis()
  }, [timetable])

  return (
    <div className="card p-4 rounded shadow">
      <h3 className="text-lg font-semibold mb-2">Timetable Analysis</h3>
      {loading && <div>Analyzing timetable...</div>}
      {!loading && !analysis && <div className="text-sm text-gray-500">No analysis available. Generate a timetable to analyze.</div>}
      {!loading && analysis && (
        <div className="space-y-3">
          {analysis.error && <div className="text-red-600">Error: {renderAny(analysis.error)}</div>}
          {analysis.parseError && <div className="text-yellow-600">Parse Error: {renderAny(analysis.parseError)}</div>}
          {analysis.balance && (
            <div>
              <div className="font-semibold">Balance</div>
              {renderAny(analysis.balance)}
            </div>
          )}
          {analysis.issues && analysis.issues.length>0 && (
            <div>
              <div className="font-semibold">Issues</div>
              <ul className="list-disc pl-5">
                {analysis.issues.map((it:any, i:number)=> <li key={i}>{it.type}: {renderAny(it.message)}</li>)}
              </ul>
            </div>
          )}
          {analysis.suggestions && analysis.suggestions.length>0 && (
            <div>
              <div className="font-semibold">Suggestions</div>
              <ul className="list-decimal pl-5">
                {analysis.suggestions.map((s:any,i:number)=> <li key={i}>{renderAny(s)}</li>)}
              </ul>
            </div>
          )}
          {analysis.verdict && (
            <div>
              <div className="font-semibold">Verdict</div>
              <div className="p-2 bg-gray-100 rounded">{analysis.verdict}</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
