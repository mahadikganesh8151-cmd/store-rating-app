import React from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'

export default function App() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 960, margin: '0 auto', padding: 16 }}>
      <header style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center' }}>
        <nav style={{ display: 'flex', gap: 12 }}>
          <Link to="/">Stores</Link>
          <Link to="/admin">Admin</Link>
          <Link to="/owner">Owner</Link>
        </nav>
        <div>
          {user ? (
            <>
              <span style={{ marginRight: 8 }}>{user.name} ({user.role})</span>
              <button onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <span> · </span>
              <Link to="/signup">Signup</Link>
            </>
          )}
        </div>
      </header>
      <hr />
      <Outlet />
    </div>
  )
}
