import { createContext } from 'react'
import type { LoginInput, User } from '../types'

export interface AuthContextValue {
  user: User | null
  token: string | null
  login: (input: LoginInput) => Promise<User>
  updateUser: (user: User) => void
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
