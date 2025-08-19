import React, { useEffect, useState } from 'react'
import api from '../api/client'

export default function AdminDashboard() {
  const [counts, setCounts] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    try {
      const { data } = await api.get('/admin/dashboard')
      setCounts(data)
    } catch (e) {
      setError(e?.response?.data?.error || 'Need ADMIN login')
    }
  }
  useEffect(() => { load() }, [])

  return (
    <div>
      <h2>Admin Dashboard</h2>
      {error && <div style={{ color: 'crimson' }}>{error}</div>}
      {counts && (
        <ul>
          <li>Total Users: {counts.users}</li>
          <li>Total Stores: {counts.stores}</li>
          <li>Total Ratings: {counts.ratings}</li>
        </ul>
      )}
      <p><small>Use Postman / Swagger later to access: /admin/users and /admin/stores with filters/sort.</small></p>
    </div>
  )
}
