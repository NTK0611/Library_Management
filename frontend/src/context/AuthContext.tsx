import { useState } from "react";
import type { ReactNode } from "react";
import {authApi} from "../api/authApi";
import type { LoginInput, User } from "../types";
import { AuthContext } from './auth-context'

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
    const [session, setSession] = useState(readSession);
    const login = async (input: LoginInput) => {
        const { user, accessToken, refreshToken } = await authApi.login(input);
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("token", accessToken);
        localStorage.setItem("refreshToken", refreshToken);
        setSession({ user, token: accessToken });
        return user;
    };

    const updateUser = (user: User) => {
        localStorage.setItem("user", JSON.stringify(user));
        setSession((current) => ({ ...current, user }));
    };

    const logout = () => {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");
        setSession({ user: null, token: null });
    };

    return (
        <AuthContext.Provider value={{ user: session.user, token: session.token, login, updateUser, logout }}>
            {children}
        </AuthContext.Provider>
    );
}
