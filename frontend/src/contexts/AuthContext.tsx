import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { authService } from '../services/authService';

interface Permission {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
}

interface User {
  id: string;
  email: string;
  isActive: boolean;
  permissions: {
    planning: Permission;
    employees: Permission;
    caisse: Permission;
    shop: Permission;
  };
}

interface Employee {
  _id: string;
  fullName: string;
  matricule: string;
  email?: string;
  phone?: string;
  picture?: string;
  profile: string;
  status: string;
  shopIds: any[];
  departmentId: any;
  roleId: any;
}

interface AuthContextType {
  user: User | null;
  employee: Employee | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState(true);

  // On mount, verify token is still valid
  useEffect(() => {
    const init = async () => {
      const savedToken = localStorage.getItem('token');
      if (!savedToken) {
        setIsLoading(false);
        return;
      }
      try {
        const data = await authService.getMe(savedToken);
        setUser(data.user);
        setEmployee(data.employee);
        setToken(savedToken);
      } catch {
        // Token invalid — try refresh
        try {
          const refreshData = await authService.refresh();
          localStorage.setItem('token', refreshData.token);
          setToken(refreshData.token);
          const meData = await authService.getMe(refreshData.token);
          setUser(meData.user);
          setEmployee(meData.employee);
        } catch {
          localStorage.removeItem('token');
          setToken(null);
        }
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authService.login(email, password);
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    setEmployee(data.employee);
  }, []);

  const logout = useCallback(async () => {
    try {
      if (token) await authService.logout(token);
    } catch {}
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setEmployee(null);
  }, [token]);

  return (
    <AuthContext.Provider value={{
      user,
      employee,
      token,
      isAuthenticated: !!user,
      isLoading,
      login,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}