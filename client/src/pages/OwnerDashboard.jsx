import React, { useEffect, useState } from 'react'
import api from '../api/client'

export default function OwnerDashboard() {
  const [info, setInfo] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    try {
      const { data } = await api.get('/owner/dashboard')
      setInfo(data)
    } catch (e) {
      setError(e?.response?.data?.error || 'Need OWNER login with linked store')
    }
  }
  useEffect(() => { load() }, [])

  return (
    <div>
      <h2>Owner Dashboard</h2>
      {error && <div style={{ color: 'crimson' }}>{error}</div>}
      {info && (
        <div>
          <p>Store: <b>{info.store.name}</b></p>
          <p>Average Rating: {info.average ? info.average.toFixed(2) : '—'} ({info.count})</p>
          <h4>Recent Raters</h4>
          <ul>
            {info.raters.map((r, i) => <li key={i}>{r.name} ({r.email}) — {r.value}</li>)}
          </ul>
        </div>
      )}
    </div>
  )
}
