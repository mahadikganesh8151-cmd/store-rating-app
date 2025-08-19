import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', address: '', password: '' })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const set = (k, v) => setForm({ ...form, [k]: v })

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      await api.post('/auth/register', form)
      // After signup, go to login
      navigate('/login')
    } catch (e) {
      setError(e?.response?.data?.error || 'Signup failed (check validation rules)')
    }
  }

  return (
    <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
      <h2>Signup (Normal User)</h2>
      <p><small>Name must be 20–60 chars; Password 8–16 chars with uppercase + special char.</small></p>
      {error && <div style={{ color: 'crimson' }}>{error}</div>}
      <input placeholder="Full Name" value={form.name} onChange={e=>set('name', e.target.value)} />
      <input placeholder="Email" value={form.email} onChange={e=>set('email', e.target.value)} />
      <input placeholder="Address" value={form.address} onChange={e=>set('address', e.target.value)} />
      <input placeholder="Password" type="password" value={form.password} onChange={e=>set('password', e.target.value)} />
      <button>Sign up</button>
    </form>
  )
}
