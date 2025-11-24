import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FileText, Upload, TrendingUp, Target, Plus } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const response = await axios.get('/api/resume/history');
      setResumes(response.data);
    } catch (error) {
      console.error('Error fetching resumes:', error);
      toast.error('Failed to load resume history');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome back, {user?.name}!</p>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Link
            to="/score"
            className="bg-gradient-to-br from-blue-600 to-blue-700 p-6 rounded-lg shadow-md hover:shadow-xl transition-all transform hover:-translate-y-1"
          >
            <div className="flex items-center">
              <Upload className="h-8 w-8 text-white mr-3" />
              <div>
                <h3 className="text-lg font-semibold text-white">Score My Resume</h3>
                <p className="text-blue-100">Get instant expert feedback</p>
              </div>
            </div>
          </Link>

          <Link
            to="/analyze"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border-l-4 border-green-600"
          >
            <div className="flex items-center">
              <Upload className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Quick Analyze</h3>
                <p className="text-gray-600">Fast resume analysis</p>
              </div>
            </div>
          </Link>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-600">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">ATS Score</h3>
                <p className="text-gray-600">Check ATS compatibility</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-purple-600">
            <div className="flex items-center">
              <Target className="h-8 w-8 text-purple-600 mr-3" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Job Match</h3>
                <p className="text-gray-600">Match with job descriptions</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-orange-600">
            <div className="flex items-center">
              <FileText className="h-8 w-8 text-orange-600 mr-3" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Cover Letter</h3>
                <p className="text-gray-600">Generate cover letters</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Resumes */}
        <div className="bg-white rounded-lg shadow-md">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Recent Analyses</h2>
          </div>
          
          {resumes.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No resumes analyzed yet</h3>
              <p className="text-gray-600 mb-4">Upload your first resume to get started with AI-powered analysis</p>
              <Link
                to="/analyze"
                className="inline-flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-5 w-5 mr-2" />
                Analyze Resume
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {resumes.map((resume, index) => (
                <div key={index} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center flex-1">
                      <FileText className="h-8 w-8 text-blue-600 mr-4" />
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {resume.originalFileName}
                        </h3>
                        <p className="text-gray-600 text-sm">
                          Analyzed on {new Date(resume.createdAt).toLocaleDateString()} at {new Date(resume.createdAt).toLocaleTimeString()}
                        </p>
                        {resume.parsedData?.name && (
                          <p className="text-gray-500 text-sm mt-1">
                            Resume for: {resume.parsedData.name}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      {resume.atsScore > 0 && (
                        <div className="text-center bg-blue-50 px-4 py-2 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600">
                            {Math.round(resume.atsScore)}
                          </div>
                          <div className="text-xs text-gray-600">ATS Score</div>
                        </div>
                      )}
                      <div className="flex flex-col space-y-2">
                        <Link
                          to={`/score?resumeId=${resume._id}`}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium text-center"
                        >
                          View Analysis
                        </Link>
                        <button
                          onClick={async () => {
                            if (window.confirm('Are you sure you want to delete this resume analysis?')) {
                              try {
                                console.log('Deleting resume with ID:', resume._id);
                                const response = await axios.delete(`/api/resume/${resume._id}`);
                                console.log('Delete response:', response.data);
                                toast.success('Resume deleted successfully');
                                await fetchResumes(); // Refresh list
                              } catch (error) {
                                console.error('Delete error:', error);
                                console.error('Error response:', error.response?.data);
                                toast.error(error.response?.data?.message || 'Failed to delete resume');
                              }
                            }
                          }}
                          className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 transition-colors text-sm font-medium"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
