import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, UserCheck, UserX, Activity, RefreshCw } from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [activeTab, setActiveTab] = useState('logs'); // 'logs' or 'students'
  const [searchQuery, setSearchQuery] = useState('');
  
  // Inline editing state
  const [editId, setEditId] = useState(null);
  const [editStudentId, setEditStudentId] = useState('');
  const [editName, setEditName] = useState('');
  
  // Success / error alerts for CRUD actions
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://127.0.0.1:5000/api/stats', { timeout: 5000 });
      setStats(response.data);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to load attendance metrics. Please make sure the backend Flask server is running.');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await axios.get('http://127.0.0.1:5000/api/students', { timeout: 5000 });
      setStudents(response.data);
    } catch (err) {
      console.error(err);
      setActionError('Failed to load registered students. Please check the backend connection.');
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    await Promise.all([fetchStats(), fetchStudents()]);
    setLoading(false);
  };

  useEffect(() => {
    handleRefresh();
  }, []);

  const handleEditClick = (student) => {
    setEditId(student.student_id);
    setEditStudentId(student.student_id);
    setEditName(student.name);
    setActionMessage('');
    setActionError('');
  };

  const handleCancelEdit = () => {
    setEditId(null);
    setEditStudentId('');
    setEditName('');
  };

  const handleSaveEdit = async (oldId) => {
    if (!editStudentId.trim() || !editName.trim()) {
      setActionError('Student ID and Name cannot be empty.');
      return;
    }
    try {
      const response = await axios.put(`http://127.0.0.1:5000/api/students/${oldId}`, {
        student_id: editStudentId.trim(),
        name: editName.trim()
      }, { timeout: 5000 });
      setActionMessage(response.data.message);
      setActionError('');
      setEditId(null);
      
      // Refresh dashboard data
      handleRefresh();
      
      setTimeout(() => setActionMessage(''), 4000);
    } catch (err) {
      console.error(err);
      setActionError(err.response?.data?.error || 'Failed to update student profile.');
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (!window.confirm(`Are you sure you want to delete student "${studentId}"? This will permanently delete all their attendance history.`)) {
      return;
    }
    try {
      const response = await axios.delete(`http://127.0.0.1:5000/api/students/${studentId}`, { timeout: 5000 });
      setActionMessage(response.data.message);
      setActionError('');
      
      // Refresh dashboard data
      handleRefresh();
      
      setTimeout(() => setActionMessage(''), 4000);
    } catch (err) {
      console.error(err);
      setActionError(err.response?.data?.error || 'Failed to delete student.');
    }
  };

  const filteredStudents = students.filter(student => 
    student.student_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-gray-500 font-semibold text-sm">Loading attendance dashboard...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-extrabold text-gray-800 tracking-tight">Analytics Overview</h2>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="flex items-center px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-600 font-semibold text-sm hover:bg-gray-50 active:scale-95 transition-all shadow-sm cursor-pointer"
        >
          <RefreshCw size={16} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center hover:shadow-md transition-shadow">
          <div className="bg-blue-50 p-4 rounded-xl text-blue-600 mr-4">
            <Users size={24} />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Total Students</p>
            <p className="text-3xl font-extrabold text-gray-800 mt-1">{stats?.total_students ?? 0}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center hover:shadow-md transition-shadow">
          <div className="bg-green-50 p-4 rounded-xl text-green-600 mr-4">
            <UserCheck size={24} />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Present Today</p>
            <p className="text-3xl font-extrabold text-gray-800 mt-1">{stats?.present_today ?? 0}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center hover:shadow-md transition-shadow">
          <div className="bg-red-50 p-4 rounded-xl text-red-600 mr-4">
            <UserX size={24} />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Absent Today</p>
            <p className="text-3xl font-extrabold text-gray-800 mt-1">{stats?.absent_today ?? 0}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center hover:shadow-md transition-shadow">
          <div className="bg-purple-50 p-4 rounded-xl text-purple-600 mr-4">
            <Activity size={24} />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Attendance Rate</p>
            <p className="text-3xl font-extrabold text-gray-800 mt-1">{stats?.attendance_rate ?? '0%'}</p>
          </div>
        </div>
      </div>

      {/* Tabs Navigator */}
      <div className="flex space-x-1 border-b border-gray-200 mb-6">
        <button
          onClick={() => { setActiveTab('logs'); setActionError(''); setActionMessage(''); }}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'logs'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          Attendance Logs
        </button>
        <button
          onClick={() => { setActiveTab('students'); setActionError(''); setActionMessage(''); }}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'students'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          Registered Students
        </button>
      </div>

      {actionMessage && (
        <div className="mb-4 p-4 bg-green-50 border border-green-100 text-green-700 rounded-xl text-sm font-semibold transition-all">
          {actionMessage}
        </div>
      )}
      {actionError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-semibold transition-all">
          {actionError}
        </div>
      )}

      {/* Main Tab Content */}
      {activeTab === 'logs' ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-bold mb-4 text-gray-800">Recent Attendance Logs</h3>
          
          {(!stats?.recent_logs || stats.recent_logs.length === 0) ? (
            <div className="text-center py-10 border-2 border-dashed border-gray-100 rounded-xl">
              <p className="text-gray-400 font-medium text-sm">No attendance logged today.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead>
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Student ID</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Time</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-55">
                  {stats.recent_logs.map((log, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">{log.student_id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-600">{log.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{log.time}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 inline-flex text-xs font-bold leading-5 rounded-lg bg-green-50 text-green-700 border border-green-100">
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <h3 className="text-lg font-bold text-gray-800">All Registered Students</h3>
            <div className="w-full md:w-64">
              <input
                type="text"
                placeholder="Search name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-gray-800"
              />
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="text-center py-10 border-2 border-dashed border-gray-100 rounded-xl">
              <p className="text-gray-400 font-medium text-sm">No students registered yet or matches search query.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead>
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Student ID (USN)</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Registered On</th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredStudents.map((student) => {
                    const isEditing = editId === student.student_id;
                    return (
                      <tr key={student.student_id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editStudentId}
                              onChange={(e) => setEditStudentId(e.target.value)}
                              className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-semibold w-full max-w-[150px]"
                            />
                          ) : (
                            student.student_id
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-600">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium w-full max-w-[200px]"
                            />
                          ) : (
                            student.name
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                          {student.created_at ? student.created_at.split('.')[0] : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-semibold">
                          {isEditing ? (
                            <div className="flex justify-end space-x-2">
                              <button
                                onClick={() => handleSaveEdit(student.student_id)}
                                className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex justify-end space-x-2">
                              <button
                                onClick={() => handleEditClick(student)}
                                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteStudent(student.student_id)}
                                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;

