import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import { Camera, CheckCircle, AlertTriangle } from 'lucide-react';

const CameraCapture = ({ mode = 'attendance' }) => {
  const webcamRef = useRef(null);
  const [status, setStatus] = useState('idle'); // idle, scanning, success, error
  const [message, setMessage] = useState('');

  const captureAndSend = useCallback(async () => {
    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) return;

    setStatus('scanning');
    setMessage('Verifying face...');

    try {
      const endpoint = mode === 'register' ? '/api/register' : '/api/mark_attendance';
      const response = await axios.post(`http://127.0.0.1:5000${endpoint}`, {
        image: imageSrc
      }, { timeout: 20000 });
      
      setStatus('success');
      setMessage(response.data.message);
      
      // Reset after 3 seconds
      setTimeout(() => {
        setStatus('idle');
        setMessage('');
      }, 3000);
      
    } catch (error) {
      setStatus('error');
      setMessage(error.response?.data?.error || 'Verification failed. Please try again.');
      setTimeout(() => setStatus('idle'), 3000);
    }
  }, [webcamRef, mode]);

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-white rounded-xl shadow-sm border border-gray-100 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">
        {mode === 'register' ? 'Register Student Face' : 'Live Attendance System'}
      </h2>
      
      <div className="relative rounded-lg overflow-hidden border-4 border-gray-200 mb-6">
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          width={640}
          height={480}
          videoConstraints={{ facingMode: "user" }}
        />
        
        {/* Scanning Overlay */}
        {status === 'scanning' && (
          <div className="absolute inset-0 bg-blue-500/20 flex items-center justify-center">
            <div className="w-48 h-48 border-4 border-blue-500 border-dashed rounded-full animate-spin"></div>
          </div>
        )}
      </div>

      <div className="h-16 flex items-center justify-center w-full mb-4">
        {status === 'success' && (
          <div className="flex items-center text-green-600 bg-green-50 px-4 py-2 rounded-lg">
            <CheckCircle className="mr-2" /> <span className="font-medium">{message}</span>
          </div>
        )}
        {status === 'error' && (
          <div className="flex items-center text-red-600 bg-red-50 px-4 py-2 rounded-lg">
            <AlertTriangle className="mr-2" /> <span className="font-medium">{message}</span>
          </div>
        )}
        {status === 'scanning' && (
          <div className="text-blue-600 font-medium animate-pulse">{message}</div>
        )}
      </div>

      <button
        onClick={captureAndSend}
        disabled={status === 'scanning'}
        className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-sm font-medium"
      >
        <Camera className="mr-2" size={20} />
        {mode === 'register' ? 'Capture & Register' : 'Scan & Mark Attendance'}
      </button>
    </div>
  );
};

export default CameraCapture;
