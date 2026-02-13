import { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const response = await axios.get('/api/auth/me', { withCredentials: true })
      setUser(response.data.user)
      setTeam(response.data.team)
    } catch (error) {
      setUser(null)
      setTeam(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (email, password) => {
    const response = await axios.post('/api/auth/login', 
      { email, password }, 
      { withCredentials: true }
    )
    setUser(response.data.user)
    setTeam(response.data.team)
    return response.data
  }

  const register = async (email, password, name, teamName) => {
    const response = await axios.post('/api/auth/register', 
      { email, password, name, teamName }, 
      { withCredentials: true }
    )
    setUser(response.data.user)
    setTeam(response.data.team)
    return response.data
  }

  const logout = async () => {
    await axios.post('/api/auth/logout', {}, { withCredentials: true })
    setUser(null)
    setTeam(null)
  }

  const value = {
    user,
    team,
    loading,
    login,
    register,
    logout,
    isAuthenticated: !!user
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
