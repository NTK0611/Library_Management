import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import {authApi} from "../api/authApi";
import type { LoginInput, User } from "../types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (input: LoginInput) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): { user: User | null; token: string | null } {
    try {
        const user = localStorage.getItem("user");
        const token = localStorage.getItem("token");
        if (user && token) { 
            return { user: JSON.parse(user) as User, token }; 
        } 
    }
    catch{
            localStorage.removeItem("user");
            localStorage.removeItem("token");
        }
        return { user: null, token: null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState(readSession());
    const login = async (input: LoginInput) => {
        const { user, accessToken } = await authApi.login(input);
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("token", accessToken);
        setSession({ user, token: accessToken });
        return user;
    };

    const logout = () => {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        setSession({ user: null, token: null });
    };

    return (
        <AuthContext.Provider value={{ user: session.user, token: session.token, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
}