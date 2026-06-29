import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import { Camera, CheckCircle, AlertTriangle, UserPlus, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const RegisterStudent = () => {
  const webcamRef = useRef(null);
  const [studentId, setStudentId] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState('idle'); // idle, scanning, success, error
  const [message, setMessage] = useState('');

  const handleRegister = useCallback(async (e) => {
    e.preventDefault();
    
    if (!studentId.trim() || !name.trim()) {
      setStatus('error');
      setMessage('Please fill in both Student ID and Name.');
      return;
    }

    const imageSrc = webcamRef.current?.getScreenshot();
    if (!imageSrc) {
      setStatus('error');
      setMessage('Webcam not ready. Please wait a moment.');
      return;
    }

    setStatus('scanning');
    setMessage('Processing face registration...');

    try {
      const response = await axios.post('http://127.0.0.1:5000/api/register', {
        student_id: studentId.trim(),
        name: name.trim(),
        image: imageSrc
      }, { timeout: 20000 });
      
      setStatus('success');
      setMessage(response.data.message || 'Student registered successfully!');
      
      // Clear inputs on success
      setStudentId('');
      setName('');
      
      // Reset status after 4 seconds
      setTimeout(() => {
        setStatus('idle');
        setMessage('');
      }, 4000);
      
    } catch (error) {
      setStatus('error');
      setMessage(error.response?.data?.error || 'Registration failed. Please try again.');
    }
  }, [webcamRef, studentId, name]);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back button */}
      <div className="mb-6">
        <Link to="/" className="inline-flex items-center text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors">
          <ArrowLeft size={16} className="mr-1" /> Back to Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left Side: Form Details */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center mb-6 text-blue-600">
              <UserPlus size={28} className="mr-2" />
              <h2 className="text-2xl font-bold text-gray-800">Student Profile</h2>
            </div>
            
            <p className="text-sm text-gray-500 mb-6 leading-relaxed">
              Enter student credentials and click capture. The system will detect the face and store the encoding key.
            </p>

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Student ID / Roll No</label>
                <input
                  type="text"
                  placeholder="e.g. STU102"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  disabled={status === 'scanning'}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-gray-800"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={status === 'scanning'}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-gray-800"
                />
              </div>
            </form>
          </div>

          <div className="mt-8 space-y-4">
            {/* Status alerts */}
            <div className="min-h-[50px] flex items-center justify-center">
              {status === 'success' && (
                <div className="flex items-center w-full text-green-600 bg-green-50 px-4 py-3 rounded-xl border border-green-100">
                  <CheckCircle className="mr-2 flex-shrink-0" size={20} />
                  <span className="text-sm font-semibold">{message}</span>
                </div>
              )}
              {status === 'error' && (
                <div className="flex items-center w-full text-red-600 bg-red-50 px-4 py-3 rounded-xl border border-red-100">
                  <AlertTriangle className="mr-2 flex-shrink-0" size={20} />
                  <span className="text-sm font-semibold">{message}</span>
                </div>
              )}
              {status === 'scanning' && (
                <div className="text-blue-600 font-semibold animate-pulse text-sm flex items-center">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-2"></div>
                  {message}
                </div>
              )}
            </div>

            <button
              onClick={handleRegister}
              disabled={status === 'scanning' || !studentId.trim() || !name.trim()}
              className="w-full flex items-center justify-center px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl disabled:opacity-50 transition-all shadow-md shadow-blue-500/10 cursor-pointer"
            >
              <Camera className="mr-2" size={20} />
              Capture & Register
            </button>
          </div>
        </div>

        {/* Right Side: Camera Window */}
        <div className="lg:col-span-3 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
          <div className="relative w-full aspect-video rounded-xl overflow-hidden border-2 border-gray-100 bg-gray-50 flex items-center justify-center">
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              className="w-full h-full object-cover"
              videoConstraints={{ facingMode: "user" }}
            />
            {status === 'scanning' && (
              <div className="absolute inset-0 bg-blue-600/10 flex items-center justify-center backdrop-blur-[1px]">
                <div className="w-24 h-24 border-4 border-blue-500 border-t-transparent border-dashed rounded-full animate-spin"></div>
              </div>
            )}
          </div>
          <div className="mt-4 text-xs text-gray-400 font-medium flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-ping mr-2"></span>
            Camera Active
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterStudent;
