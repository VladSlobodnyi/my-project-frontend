
import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Auth from './pages/Auth';
import Home from './pages/Home';
import apiService from './api/apiService';
import './styles/App.css';  

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAuth = () => {
            const token = apiService.getAccessToken();
            setIsAuthenticated(!!token);
            setLoading(false);
        };
        checkAuth();
    }, []);

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100vh',
                fontSize: '1rem',
                color: 'var(--text-secondary)'
            }}>
                Loading...
            </div>
        );
    }

    return (
        <Routes>
            <Route 
                path="/login" 
                element={
                    isAuthenticated ? 
                    <Navigate to="/" replace /> : 
                    <Auth onLoginSuccess={() => setIsAuthenticated(true)} />
                } 
            />
            <Route 
                path="/" 
                element={
                    isAuthenticated ? 
                    <Home onLogout={() => setIsAuthenticated(false)} /> : 
                    <Navigate to="/login" replace />
                } 
            />
            <Route 
                path="*" 
                element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />} 
            />
        </Routes>
    );
}

export default App;