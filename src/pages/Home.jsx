import { useState, useEffect } from 'react';
import apiService from '../api/apiService';
import '../styles/App.css';

const Home = ({ onLogout }) => {
    const [tracks, setTracks] = useState([]);
    const [currentTrack, setCurrentTrack] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [audio] = useState(new Audio());
    const [showUpload, setShowUpload] = useState(false);
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [uploadFile, setUploadFile] = useState(null);
    const [uploadTitle, setUploadTitle] = useState('');

    useEffect(() => {
        loadTracks();
    }, []);

    const loadTracks = async () => {
        const data = await apiService.getTracks();
        setTracks(data);
    };

    // ✅ ВИПРАВЛЕНО: Streaming з авторизацією
    const handleTrackClick = async (track) => {
        if (currentTrack?.id === track.id) {
            isPlaying ? audio.pause() : audio.play();
            setIsPlaying(!isPlaying);
        } else {
            try {
                // Отримуємо URL і headers з токеном
                const streamConfig = apiService.getTrackStreamUrl(track.id);
                
                // Завантажуємо аудіо через fetch з авторизацією
                const response = await fetch(streamConfig.url, {
                    method: 'GET',
                    headers: streamConfig.headers,
                    credentials: 'include'
                });

                if (!response.ok) {
                    throw new Error('Failed to load track');
                }

                // Конвертуємо response в blob
                const blob = await response.blob();
                const objectUrl = URL.createObjectURL(blob);
                
                // Встановлюємо blob URL як джерело аудіо
                audio.src = objectUrl;
                audio.play();
                setCurrentTrack(track);
                setIsPlaying(true);

                // Очищуємо blob URL після завершення
                audio.onended = () => {
                    URL.revokeObjectURL(objectUrl);
                    setIsPlaying(false);
                };
            } catch (error) {
                console.error('Failed to load track:', error);
                alert('Failed to load track. Please try again.');
            }
        }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!uploadFile || !uploadTitle) return;

        const formData = new FormData();
        formData.append('file', uploadFile);
        formData.append('title', uploadTitle);

        try {
            await apiService.uploadTrack(formData);
            setShowUpload(false);
            setUploadFile(null);
            setUploadTitle('');
            loadTracks();
        } catch (error) {
            console.error('Upload failed');
            alert('Upload failed. Please try again.');
        }
    };

    const handleDelete = async (trackId) => {
        try {
            await apiService.deleteTrack(trackId);
            loadTracks();
            if (currentTrack?.id === trackId) {
                audio.pause();
                setCurrentTrack(null);
                setIsPlaying(false);
            }
        } catch (error) {
            console.error('Delete failed');
            alert('Delete failed. Please try again.');
        }
    };

    const handleLogout = async () => {
        await apiService.logout();
        onLogout();
    };

    return (
        <div className="app">
            {/* Header */}
            <header className="header">
                <div className="container">
                    <div className="header-content">
                        <h1 className="logo">Music</h1>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button 
                                className="btn btn-primary"
                                onClick={() => setShowUpload(true)}
                            >
                                Upload
                            </button>
                            <button 
                                className="btn btn-ghost"
                                onClick={() => setShowLogoutModal(true)}
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="main">
                <div className="container">
                    <h2 style={{ marginBottom: '1.5rem' }}>Your Library</h2>
                    {tracks.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">♪</div>
                            <p>No tracks yet</p>
                            <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                                Upload your first track to get started
                            </p>
                        </div>
                    ) : (
                        <div className="track-list">
                            {tracks.map((track) => (
                                <div
                                    key={track.id}
                                    className={`track-item ${currentTrack?.id === track.id ? 'active' : ''}`}
                                    onClick={() => handleTrackClick(track)}
                                >
                                    <div className="track-icon">
                                        {currentTrack?.id === track.id && isPlaying ? '▶' : '♪'}
                                    </div>
                                    <div className="track-info">
                                        <div className="track-title">{track.title}</div>
                                        <div className="track-artist">Unknown Artist</div>
                                    </div>
                                    <div className="track-actions">
                                        <button
                                            className="btn btn-ghost"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDelete(track.id);
                                            }}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>

            {/* Player */}
            {currentTrack && (
                <div className="player">
                    <div className="player-content">
                        <div className="player-info">
                            <div className="track-title">{currentTrack.title}</div>
                            <div className="track-artist">Unknown Artist</div>
                        </div>
                        <div className="player-controls">
                            <div className="player-buttons">
                                <button 
                                    className="btn btn-ghost"
                                    onClick={() => {
                                        if (isPlaying) {
                                            audio.pause();
                                        } else {
                                            audio.play();
                                        }
                                        setIsPlaying(!isPlaying);
                                    }}
                                >
                                    {isPlaying ? '⏸' : '▶'}
                                </button>
                            </div>
                            <div className="player-progress">
                                <div className="player-progress-bar" style={{ width: '0%' }}></div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Upload Modal */}
            {showUpload && (
                <div className="modal-overlay" onClick={() => setShowUpload(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">Upload Track</h2>
                        <form onSubmit={handleUpload}>
                            <div className="form-group">
                                <label className="form-label">Title</label>
                                <input
                                    type="text"
                                    className="input"
                                    value={uploadTitle}
                                    onChange={(e) => setUploadTitle(e.target.value)}
                                    placeholder="Enter track title"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Audio File</label>
                                <input
                                    type="file"
                                    accept="audio/*"
                                    onChange={(e) => setUploadFile(e.target.files[0])}
                                    style={{ display: 'block', width: '100%' }}
                                    required
                                />
                            </div>
                            <div className="modal-buttons">
                                <button 
                                    type="button"
                                    className="btn"
                                    onClick={() => setShowUpload(false)}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Upload
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Logout Modal */}
            {showLogoutModal && (
                <div className="modal-overlay" onClick={() => setShowLogoutModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">Logout</h2>
                        <p className="modal-text">Are you sure you want to logout?</p>
                        <div className="modal-buttons">
                            <button 
                                className="btn"
                                onClick={() => setShowLogoutModal(false)}
                            >
                                Cancel
                            </button>
                            <button 
                                className="btn btn-primary"
                                onClick={handleLogout}
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Home;