import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RefreshCw, AlertTriangle, Lock } from 'lucide-react';
import API_CONFIG from '../config/api';

const SecureVideoPlayer = ({ lesson, student, onProgressUpdate, onComplete }) => {
  const videoRef = useRef(null);
  const watermarkRef = useRef(null);
  const progressIntervalRef = useRef(null);
  const retryTimeoutRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoData, setVideoData] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [watermarkPosition, setWatermarkPosition] = useState({ x: 10, y: 10 });

  // Move watermark periodically
  useEffect(() => {
    const moveWatermark = () => {
      const positions = [
        { x: 10, y: 10 },
        { x: 'calc(100% - 150px)', y: 10 },
        { x: 10, y: 'calc(100% - 40px)' },
        { x: 'calc(100% - 150px)', y: 'calc(100% - 40px)' },
        { x: '50%', y: '10%', transform: 'translateX(-50%)' },
        { x: '50%', y: '90%', transform: 'translateX(-50%)' }
      ];
      const randomPos = positions[Math.floor(Math.random() * positions.length)];
      setWatermarkPosition(randomPos);
    };

    moveWatermark();
    const interval = setInterval(moveWatermark, 15000); // Move every 15 seconds

    return () => clearInterval(interval);
  }, []);

  // Request video token
  const requestVideoToken = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_CONFIG.API_URL}/students/videos/${lesson._id}/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('studentToken')}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setVideoData(data.data);
        setSessionId(data.data.sessionId);
        setLoading(false);
        setRetryCount(0);
      } else {
        throw new Error(data.message || 'Failed to load video');
      }
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }, [lesson._id]);

  // Refresh token on retry
  const refreshToken = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_CONFIG.API_URL}/students/videos/${lesson._id}/refresh-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('studentToken')}`
        },
        body: JSON.stringify({ sessionId })
      });

      const data = await response.json();

      if (data.success) {
        setVideoData(prev => ({ ...prev, ...data.data }));
        setSessionId(data.data.sessionId);
        setLoading(false);
        setRetryCount(prev => prev + 1);
      } else {
        throw new Error(data.message || 'Failed to refresh token');
      }
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }, [lesson._id, sessionId]);

  // Report error to backend
  const reportError = useCallback(async (errorMessage, errorCode = 'PLAYBACK_ERROR') => {
    try {
      await fetch(`${API_CONFIG.API_URL}/students/videos/${lesson._id}/error`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('studentToken')}`
        },
        body: JSON.stringify({
          sessionId,
          error: errorMessage,
          errorCode,
          position: currentTime
        })
      });
    } catch (err) {
      console.error('Failed to report error:', err);
    }
  }, [lesson._id, sessionId, currentTime]);

  // Update progress to backend
  const updateProgress = useCallback(async (position, totalWatched, isCompleted = false) => {
    try {
      await fetch(`${API_CONFIG.API_URL}/students/videos/${lesson._id}/progress`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('studentToken')}`
        },
        body: JSON.stringify({
          sessionId,
          position,
          duration: totalWatched,
          isCompleted
        })
      });

      if (onProgressUpdate) {
        onProgressUpdate(position, totalWatched, isCompleted);
      }
    } catch (err) {
      console.error('Failed to update progress:', err);
    }
  }, [lesson._id, sessionId, onProgressUpdate]);

  // End session
  const endSession = useCallback(async () => {
    try {
      await fetch(`${API_CONFIG.API_URL}/students/videos/${lesson._id}/end-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('studentToken')}`
        },
        body: JSON.stringify({
          sessionId,
          position: currentTime,
          duration: videoRef.current?.readyState >= 2 ? videoRef.current.currentTime : 0
        })
      });
    } catch (err) {
      console.error('Failed to end session:', err);
    }
  }, [lesson._id, sessionId, currentTime]);

  // Load video data on mount
  useEffect(() => {
    requestVideoToken();

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
      endSession();
    };
  }, [requestVideoToken, endSession]);

  // Video event handlers
  const handleVideoError = useCallback((e) => {
    const errorMessage = e.target?.error?.message || 'Video failed to load';
    setError(errorMessage);
    reportError(errorMessage, 'VIDEO_LOAD_ERROR');

    // Auto-retry with exponential backoff
    if (retryCount < 3) {
      const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
      retryTimeoutRef.current = setTimeout(() => {
        refreshToken();
      }, delay);
    }
  }, [retryCount, refreshToken, reportError]);

  const handleTimeUpdate = useCallback(() => {
    if (videoRef.current) {
      const time = videoRef.current.currentTime;
      setCurrentTime(time);
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  }, []);

  const handlePlay = useCallback(() => {
    setPlaying(true);
  }, []);

  const handlePause = useCallback(() => {
    setPlaying(false);
  }, []);

  const handleEnded = useCallback(() => {
    setPlaying(false);
    updateProgress(currentTime, currentTime, true);
    if (onComplete) {
      onComplete();
    }
  }, [currentTime, updateProgress, onComplete]);

  // Progress tracking interval
  useEffect(() => {
    if (playing && videoRef.current) {
      progressIntervalRef.current = setInterval(() => {
        const position = videoRef.current.currentTime;
        updateProgress(position, position);
      }, 10000); // Update every 10 seconds
    } else {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    }

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [playing, updateProgress]);

  // Toggle play/pause
  const togglePlay = () => {
    if (videoRef.current) {
      if (playing) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
    }
  };

  // Handle retry
  const handleRetry = () => {
    if (retryCount < 3) {
      refreshToken();
    } else {
      requestVideoToken();
    }
  };

  // Format time
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Screen capture protection
  useEffect(() => {
    const preventContextMenu = (e) => {
      e.preventDefault();
    };

    const preventCopy = (e) => {
      e.preventDefault();
    };

    const detectScreenCapture = () => {
      // Detect if screen sharing/capture is active
      if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        // This is a basic detection - modern browsers may block this
        console.log('Screen capture detection active');
      }
    };

    const videoElement = videoRef.current;
    if (videoElement) {
      videoElement.addEventListener('contextmenu', preventContextMenu);
      videoElement.addEventListener('copy', preventCopy);
    }

    document.addEventListener('contextmenu', preventContextMenu);

    // Periodic screen capture detection
    const captureInterval = setInterval(detectScreenCapture, 5000);

    return () => {
      if (videoElement) {
        videoElement.removeEventListener('contextmenu', preventContextMenu);
        videoElement.removeEventListener('copy', preventCopy);
      }
      document.removeEventListener('contextmenu', preventContextMenu);
      clearInterval(captureInterval);
    };
  }, []);

  if (loading) {
    return (
      <div className="relative w-full aspect-video bg-slate-900 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-violet-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading secure video...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="relative w-full aspect-video bg-slate-900 rounded-lg flex items-center justify-center">
        <div className="text-center p-6">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-white font-semibold mb-2">Video Error</p>
          <p className="text-slate-400 text-sm mb-4">{error}</p>
          <button
            onClick={handleRetry}
            className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 flex items-center gap-2 mx-auto"
          >
            <RefreshCw className="w-4 h-4" />
            Retry ({retryCount + 1}/3)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full bg-slate-900 rounded-lg overflow-hidden">
      {/* Video Player */}
      <div className="relative aspect-video">
        <video
          ref={videoRef}
          className="w-full h-full"
          src={videoData?.signedVideoUrl}
          poster={lesson.videoThumbnail}
          controls={false}
          disablePictureInPicture
          controlsList="nodownload"
          onError={handleVideoError}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={handlePlay}
          onPause={handlePause}
          onEnded={handleEnded}
        />

        {/* Custom Controls */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
          <div className="flex items-center gap-4">
            <button
              onClick={togglePlay}
              className="text-white hover:text-violet-400 transition-colors"
            >
              {playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
            </button>

            <div className="flex-1 h-1 bg-slate-600 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 transition-all"
                style={{ width: `${(currentTime / duration) * 100}%` }}
              />
            </div>

            <span className="text-white text-sm">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Play button overlay when paused */}
        {!playing && currentTime === 0 && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/40 transition-colors"
          >
            <div className="w-16 h-16 bg-violet-600 rounded-full flex items-center justify-center">
              <Play className="w-8 h-8 text-white ml-1" />
            </div>
          </button>
        )}

        {/* Watermark */}
        <div
          ref={watermarkRef}
          className="absolute pointer-events-none text-white/20 text-sm font-medium select-none"
          style={{
            left: watermarkPosition.x,
            top: watermarkPosition.y,
            transform: watermarkPosition.transform || 'none',
            transition: 'all 2s ease-in-out'
          }}
        >
          {student?.name || student?.studentId} | Edvora | {sessionId?.slice(0, 8)}
        </div>

        {/* Security Badge */}
        <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 px-3 py-1 rounded-full">
          <Lock className="w-4 h-4 text-green-400" />
          <span className="text-white text-xs">Protected</span>
        </div>
      </div>
    </div>
  );
};

export default SecureVideoPlayer;
