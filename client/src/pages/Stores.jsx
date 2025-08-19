import React, { useEffect, useState } from 'react'
import api from '../api/client'

export default function Stores() {
  const [q, setQ] = useState({ name: '', address: '' })
  const [data, setData] = useState({ items: [], total: 0, page: 1, pageSize: 10 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true); setError('')
    try {
      const { data } = await api.get('/stores', { params: { name: q.name, address: q.address, page: 1, pageSize: 20 } })
      setData(data)
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load stores (Login first)')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function rate(id, value) {
    try {
      await api.post(`/stores/${id}/ratings`, { value })
      await load()
    } catch (e) {
      alert(e?.response?.data?.error || 'Rating failed')
    }
  }

  return (
    <div>
      <h2>Stores</h2>
      <div style={{ display: 'flex', gap: 8 }}>
        <input placeholder="Search by name" value={q.name} onChange={e=>setQ({...q, name: e.target.value})} />
        <input placeholder="Search by address" value={q.address} onChange={e=>setQ({...q, address: e.target.value})} />
        <button onClick={load}>Search</button>
      </div>
      {loading ? <p>Loading…</p> : error ? <p style={{color:'crimson'}}>{error}</p> : (
        <table border="1" cellPadding="6" style={{ marginTop: 12, width: '100%' }}>
          <thead>
            <tr>
              <th>Name</th><th>Address</th><th>Avg Rating</th><th>My Rating</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map(s => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{s.address}</td>
                <td>{s.overallAvg ? s.overallAvg.toFixed(2) : '—'} ({s.overallCount})</td>
                <td>{s.myRating ?? '—'}</td>
                <td>
                  <select defaultValue={s.myRating ?? ''} onChange={e => rate(s.id, Number(e.target.value))}>
                    <option value='' disabled>Rate</option>
                    {[1,2,3,4,5].map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
