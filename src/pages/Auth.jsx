import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiService from '../api/apiService';
import '../styles/App.css';

const Auth = ({ onLoginSuccess }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        username: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isLogin) {
                await apiService.login({
                    email: formData.email,
                    password: formData.password
                });
                
                console.log('Login successful');
                
                if (onLoginSuccess) {
                    onLoginSuccess();
                }
                
                navigate('/', { replace: true });
                
            } else {
                await apiService.register({
                    email: formData.email,
                    password: formData.password,
                    username: formData.username
                });
                
                setIsLogin(true);
                setFormData({ email: formData.email, password: '', username: '' });
                setError('Registration successful! Please login.');
            }
        } catch (err) {
            console.error('Authentication failed');
            setError(err.message || 'Authentication failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-box">
                <h1 className="auth-title">
                    {isLogin ? 'Login' : 'Register'}
                </h1>
                
                <form onSubmit={handleSubmit} className="auth-form">
                    {!isLogin && (
                        <div className="form-group">
                            <label className="form-label">Username</label>
                            <input
                                type="text"
                                name="username"
                                className="input"
                                placeholder="Enter username"
                                value={formData.username}
                                onChange={handleChange}
                                required={!isLogin}
                            />
                        </div>
                    )}
                    
                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <input
                            type="email"
                            name="email"
                            className="input"
                            placeholder="Enter email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            name="password"
                            className="input"
                            placeholder="Enter password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            minLength="8"
                        />
                    </div>
                    
                    {error && (
                        <div className={error.includes('successful') ? 'success-message' : 'error-message'}>
                            {error}
                        </div>
                    )}
                    
                    <button 
                        type="submit" 
                        className="btn btn-primary"
                        disabled={loading}
                        style={{ width: '100%' }}
                    >
                        {loading ? 'Loading...' : (isLogin ? 'Login' : 'Register')}
                    </button>
                </form>
                
                <div className="auth-toggle">
                    <button 
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setError('');
                            setFormData({ email: '', password: '', username: '' });
                        }}
                        className="btn btn-ghost"
                        disabled={loading}
                    >
                        {isLogin ? 'Need an account? Register' : 'Have an account? Login'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Auth;