const API_BASE_URL = 'http://localhost:8080/api';

class ApiService {
    constructor() {
        this.accessToken = null;
        this.loadToken();
    }

    loadToken() {
        try {
            const token = localStorage.getItem('accessToken');
            if (token) {
                this.accessToken = token;
            }
        } catch (error) {
            console.error('Failed to load token from localStorage');
        }
    }

    setAccessToken(token) {
        this.accessToken = token;
        if (token) {
            try {
                localStorage.setItem('accessToken', token);
            } catch (error) {
                console.error('Failed to save token to localStorage');
            }
        } else {
            try {
                localStorage.removeItem('accessToken');
            } catch (error) {
                console.error('Failed to remove token from localStorage');
            }
        }
    }

    getAccessToken() {
        if (!this.accessToken) {
            this.loadToken();
        }
        return this.accessToken;
    }

    async refreshAccessToken() {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
                method: 'POST',
                credentials: 'include'
            });

            if (response.ok) {
                const data = await this.parseResponse(response);
                if (data && data.accessToken) {
                    this.setAccessToken(data.accessToken);
                    return data.accessToken;
                }
            }
            this.setAccessToken(null);
            return null;
        } catch (error) {
            console.error('Token refresh failed');
            this.setAccessToken(null);
            return null;
        }
    }

    async parseResponse(response) {
        const contentType = response.headers.get('content-type');
        if (response.status === 204) {
            return null;
        }
        if (contentType && contentType.includes('application/json')) {
            const text = await response.text();
            return text ? JSON.parse(text) : null;
        }
        return await response.text();
    }

    async request(url, options = {}) {
        const token = this.getAccessToken();
        const defaultHeaders = {
            'Content-Type': 'application/json',
        };

        if (token) {
            defaultHeaders['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            ...options,
            headers: {
                ...defaultHeaders,
                ...options.headers,
            },
            credentials: 'include'
        };

        try {
            let response = await fetch(url, config);

            if (response.status === 401 && token) {
                const newToken = await this.refreshAccessToken();
                if (newToken) {
                    config.headers['Authorization'] = `Bearer ${newToken}`;
                    response = await fetch(url, config);
                }
            }

            return response;
        } catch (error) {
            console.error('API request failed:', error.message);
            throw error;
        }
    }

    async register(userData) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData),
                credentials: 'include'
            });

            const data = await this.parseResponse(response);

            if (!response.ok) {
                throw new Error(data?.error || data?.message || 'Registration failed');
            }

            return data;
        } catch (error) {
            console.error('Registration error:', error.message);
            throw error;
        }
    }

    async login(credentials) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(credentials),
                credentials: 'include'
            });

            const data = await this.parseResponse(response);

            if (!response.ok) {
                throw new Error(data?.error || data?.message || 'Login failed');
            }

            if (data && data.accessToken) {
                this.setAccessToken(data.accessToken);
                console.log('Login successful');
            } else {
                throw new Error('No access token received');
            }

            return data;
        } catch (error) {
            console.error('Login error:', error.message);
            throw error;
        }
    }

    async logout() {
        try {
            await this.request(`${API_BASE_URL}/auth/logout`, {
                method: 'POST'
            });
        } catch (error) {
            console.error('Logout error');
        } finally {
            this.setAccessToken(null);
        }
    }

    async getTracks() {
        try {
            const response = await this.request(`${API_BASE_URL}/tracks`);
            if (!response.ok) {
                const errorData = await this.parseResponse(response);
                throw new Error(errorData?.error || errorData?.message || 'Failed to fetch tracks');
            }
            const data = await this.parseResponse(response);
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error('Failed to fetch tracks');
            return [];
        }
    }

    async uploadTrack(formData) {
        const token = this.getAccessToken();
        try {
            const response = await fetch(`${API_BASE_URL}/tracks/upload`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData,
                credentials: 'include'
            });

            if (!response.ok) {
                const errorData = await this.parseResponse(response);
                throw new Error(errorData?.error || errorData?.message || 'Upload failed');
            }

            const data = await this.parseResponse(response);
            return data || { success: true };
        } catch (error) {
            console.error('Upload failed');
            throw error;
        }
    }

    async deleteTrack(trackId) {
        try {
            const response = await this.request(`${API_BASE_URL}/tracks/${trackId}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                const errorData = await this.parseResponse(response);
                throw new Error(errorData?.error || errorData?.message || 'Failed to delete track');
            }

            return true;
        } catch (error) {
            console.error('Failed to delete track');
            throw error;
        }
    }

   
    getTrackStreamUrl(trackId) {
        const token = this.getAccessToken();
        return {
            url: `${API_BASE_URL}/tracks/${trackId}/stream`,
            headers: {
                'Authorization': `Bearer ${token}`
            }
        };
    }
}

export default new ApiService();