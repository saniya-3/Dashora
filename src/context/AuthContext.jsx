import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/authService.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    try {
      setUser(authService.getCurrentUser())
    } catch (loadError) {
      setError(loadError.message || 'Could not load your saved account.')
    } finally {
      setLoading(false)
    }
  }, [])

  const register = useCallback(async (details) => {
    const signedInUser = await authService.register(details)
    setUser(signedInUser)
    setError('')
    return signedInUser
  }, [])

  const signIn = useCallback(async (details) => {
    const signedInUser = await authService.signIn(details)
    setUser(signedInUser)
    setError('')
    return signedInUser
  }, [])

  const updateProfile = useCallback((details) => {
    if (!user) throw new Error('Sign in to update your profile.')
    const updatedUser = authService.updateProfile(user.id, details)
    setUser(updatedUser)
    setError('')
    return updatedUser
  }, [user])

  const signOut = useCallback(() => {
    authService.signOut()
    setUser(null)
    setError('')
  }, [])

  const value = useMemo(() => ({
    user, loading, error, clearError: () => setError(''),
    register, signIn, updateProfile, signOut,
  }), [user, loading, error, register, signIn, updateProfile, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
