import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import CameraCapture from './components/CameraCapture';
import RegisterStudent from './pages/RegisterStudent';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
        <nav className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-4 px-6 shadow-md">
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <Link to="/" className="text-2xl font-extrabold tracking-tight flex items-center hover:opacity-90">
              <span className="bg-white text-blue-600 px-2.5 py-1 rounded-lg text-lg font-black mr-2">SA</span>
              Smart Attendance
            </Link>
            <div className="flex space-x-6 text-sm font-semibold">
              <Link to="/" className="hover:text-blue-200 transition-colors">Dashboard</Link>
              <Link to="/attendance" className="hover:text-blue-200 transition-colors">Live Attendance</Link>
              <Link to="/register" className="hover:text-blue-200 transition-colors bg-white/10 px-3 py-1.5 rounded-lg">Register Student</Link>
            </div>
          </div>
        </nav>
        
        <main className="max-w-6xl mx-auto w-full p-6 flex-grow">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/attendance" element={<CameraCapture mode="attendance" />} />
            <Route path="/register" element={<RegisterStudent />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;

