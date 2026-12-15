import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi, TOKEN_KEY, USER_KEY } from '../api/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(USER_KEY))
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const handleExpired = () => {
      setUser(null)
      navigate('/login', { replace: true })
    }
    window.addEventListener('auth-expired', handleExpired)
    return () => window.removeEventListener('auth-expired', handleExpired)
  }, [navigate])

  const login = async (credentials) => {
    setLoading(true)
    try {
      const { data } = await authApi.login(credentials)
      const token = data.token || data.accessToken
      const authenticatedUser = data.user
      if (!token || !authenticatedUser) throw new Error('The server returned an invalid login response.')
      sessionStorage.setItem(TOKEN_KEY, token)
      sessionStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser))
      setUser(authenticatedUser)
      const role = String(authenticatedUser.role).toLowerCase()
      navigate(role === 'employee' ? '/user' : `/${role}`, { replace: true })
      return authenticatedUser
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(USER_KEY)
    setUser(null)
    navigate('/login', { replace: true })
  }

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
