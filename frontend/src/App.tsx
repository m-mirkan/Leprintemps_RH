import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import PlanningPage from './pages/PlanningPage';
import Sidebar from './components/Sidebar';

function Layout() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#070d09' }}>
      <Sidebar />
      <main style={{ flex: 1, minWidth: 0 }}>
        <Routes>
          <Route path="/planning" element={<PlanningPage />} />
          <Route path="/employees" element={<div style={{color:'rgba(240,232,213,0.5)',padding:'2rem',fontFamily:'DM Sans,sans-serif'}}>Employees — coming soon</div>} />
          <Route path="*" element={<Navigate to="/planning" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return (
    <div style={{
      display:'flex', alignItems:'center', justifyContent:'center',
      minHeight:'100vh', background:'#060f0a',
    }}>
      <div style={{
        width:20, height:20,
        border:'1.5px solid rgba(180,155,100,0.2)',
        borderTopColor:'rgba(180,155,100,0.8)',
        borderRadius:'50%',
        animation:'spin 0.65s linear infinite',
      }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}