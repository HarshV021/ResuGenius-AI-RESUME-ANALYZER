import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useAuth } from '../context/AuthContext';
import { Upload, FileText, Brain, Target, TrendingUp, Download, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

const Analyze = () => {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [showJobMatch, setShowJobMatch] = useState(false);
  const [jobMatchResult, setJobMatchResult] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [rewrittenBullets, setRewrittenBullets] = useState([]);
  const [improvements, setImprovements] = useState(null);
  const [atsDetails, setAtsDetails] = useState(null);

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setFile(file);
      setAnalysis(null);
      setJobMatchResult(null);
      setCoverLetter('');
      setRewrittenBullets([]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    maxFiles: 1
  });

  const analyzeResume = async () => {
    if (!file) {
      toast.error('Please select a file first');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);

      const response = await axios.post('/api/resume/analyze', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setAnalysis(response.data);
      toast.success('Resume analyzed successfully!');
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Failed to analyze resume');
    } finally {
      setLoading(false);
    }
  };

  const getATSScore = async () => {
    if (!analysis) return;

    setLoading(true);
    try {
      const response = await axios.post('/api/resume/ats', {
        parsed: analysis
      });
      
      // Handle both old and new response format
      const score = response.data.overall_score || response.data.score || 0;
      setAnalysis(prev => ({ ...prev, atsScore: score }));
      setAtsDetails(response.data);
      toast.success('ATS analysis complete!');
    } catch (error) {
      console.error('ATS error:', error);
      toast.error('Failed to calculate ATS score');
    } finally {
      setLoading(false);
    }
  };

  const getImprovements = async () => {
    if (!analysis) return;

    setLoading(true);
    try {
      const response = await axios.post('/api/resume/improvements', {
        parsed: analysis
      });
      
      setImprovements(response.data);
      toast.success('Improvement suggestions generated!');
    } catch (error) {
      console.error('Improvements error:', error);
      toast.error('Failed to get improvements');
    } finally {
      setLoading(false);
    }
  };

  const matchJob = async () => {
    if (!analysis || !jobDescription.trim()) {
      toast.error('Please provide a job description');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/resume/match', {
        parsed: analysis,
        jd_text: jobDescription
      });
      
      setJobMatchResult(response.data);
      setShowJobMatch(true);
      toast.success('Job match analysis complete!');
    } catch (error) {
      console.error('Job match error:', error);
      toast.error('Failed to analyze job match');
    } finally {
      setLoading(false);
    }
  };

  const generateCoverLetter = async () => {
    if (!analysis || !jobDescription.trim()) {
      toast.error('Please provide a job description');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/resume/cover', {
        parsed: analysis,
        jd_text: jobDescription
      });
      
      setCoverLetter(response.data.cover);
      toast.success('Cover letter generated!');
    } catch (error) {
      console.error('Cover letter error:', error);
      toast.error('Failed to generate cover letter');
    } finally {
      setLoading(false);
    }
  };

  const rewriteBullets = async () => {
    if (!analysis || !analysis.bullets || analysis.bullets.length === 0) {
      toast.error('No bullet points found to rewrite');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/resume/rewrite', {
        bullets: analysis.bullets
      });
      
      setRewrittenBullets(response.data.result);
      toast.success('Bullet points rewritten!');
    } catch (error) {
      console.error('Rewrite error:', error);
      toast.error('Failed to rewrite bullet points');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Please sign in to analyze resumes</h2>
          <p className="text-gray-600">You need to be logged in to use the resume analyzer.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Resume Analyzer</h1>
          <p className="text-gray-600">Upload your resume for AI-powered analysis and optimization</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Upload Resume</h2>
            
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              {isDragActive ? (
                <p className="text-blue-600">Drop the file here...</p>
              ) : (
                <div>
                  <p className="text-gray-600 mb-2">
                    Drag and drop your resume here, or click to select
                  </p>
                  <p className="text-sm text-gray-500">
                    Supports PDF and DOCX files
                  </p>
                </div>
              )}
            </div>

            {file && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center">
                  <FileText className="h-5 w-5 text-green-600 mr-2" />
                  <span className="text-green-800 font-medium">{file.name}</span>
                </div>
              </div>
            )}

            <button
              onClick={analyzeResume}
              disabled={!file || loading}
              className="w-full mt-4 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <RefreshCw className="h-5 w-5 animate-spin mr-2" />
              ) : (
                <Brain className="h-5 w-5 mr-2" />
              )}
              {loading ? 'Analyzing...' : 'Analyze Resume'}
            </button>
          </div>

          {/* Analysis Results */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Analysis Results</h2>
            
            {!analysis ? (
              <div className="text-center py-8">
                <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Upload and analyze a resume to see results</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Basic Info */}
                <div className="border-b pb-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Basic Information</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Name:</span>
                      <p className="font-medium">{analysis.name || 'Not detected'}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Email:</span>
                      <p className="font-medium">{analysis.email || 'Not detected'}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Phone:</span>
                      <p className="font-medium">{analysis.phone || 'Not detected'}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Skills:</span>
                      <p className="font-medium">{analysis.skills?.length || 0} detected</p>
                    </div>
                  </div>
                </div>

                {/* Skills */}
                {analysis.skills && analysis.skills.length > 0 && (
                  <div className="border-b pb-4">
                    <h3 className="font-semibold text-gray-900 mb-2">Skills Detected</h3>
                    <div className="flex flex-wrap gap-2">
                      {analysis.skills.map((skill, index) => (
                        <span
                          key={index}
                          className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* ATS Score */}
                <div className="border-b pb-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">ATS Score</h3>
                    <button
                      onClick={getATSScore}
                      disabled={loading}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      {analysis.atsScore ? 'Refresh' : 'Calculate'}
                    </button>
                  </div>
                  {analysis.atsScore ? (
                    <div className="flex items-center">
                      <div className="text-3xl font-bold text-blue-600 mr-4">
                        {Math.round(analysis.atsScore)}
                      </div>
                      <div className="flex-1">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{ width: `${analysis.atsScore}%` }}
                          ></div>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {analysis.atsScore >= 80 ? 'Excellent' : 
                           analysis.atsScore >= 60 ? 'Good' : 
                           analysis.atsScore >= 40 ? 'Fair' : 'Needs Improvement'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-600">Click "Calculate" to get your ATS score</p>
                  )}
                </div>

                {/* Get Improvements Button */}
                <div className="border-b pb-4">
                  <button
                    onClick={getImprovements}
                    disabled={loading}
                    className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center"
                  >
                    <Brain className="h-4 w-4 mr-2" />
                    {loading ? 'Analyzing...' : improvements ? 'Refresh Suggestions' : 'Get AI Improvement Suggestions'}
                  </button>
                </div>

                {/* Job Matching */}
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Job Matching</h3>
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste job description here..."
                    className="w-full p-3 border border-gray-300 rounded-lg mb-2"
                    rows="3"
                  />
                  <div className="flex space-x-2">
                    <button
                      onClick={matchJob}
                      disabled={loading || !jobDescription.trim()}
                      className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      <Target className="h-4 w-4 mr-2" />
                      Match Job
                    </button>
                    <button
                      onClick={generateCoverLetter}
                      disabled={loading || !jobDescription.trim()}
                      className="flex-1 bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      Cover Letter
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Job Match Results */}
        {showJobMatch && jobMatchResult && (
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Job Match Analysis</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Match Score</h3>
                <div className="flex items-center">
                  <div className="text-3xl font-bold text-green-600 mr-4">
                    {jobMatchResult.match_score || (jobMatchResult.score ? Math.round(jobMatchResult.score * 100) : 0)}%
                  </div>
                  <div className="flex-1">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${jobMatchResult.match_score || (jobMatchResult.score ? jobMatchResult.score * 100 : 0)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Missing Skills</h3>
                {jobMatchResult.missing_skills && jobMatchResult.missing_skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {jobMatchResult.missing_skills.map((skill, index) => (
                      <span
                        key={index}
                        className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : jobMatchResult.missing && jobMatchResult.missing.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {jobMatchResult.missing.map((skill, index) => (
                      <span
                        key={index}
                        className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-green-600">No missing skills detected!</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Cover Letter */}
        {coverLetter && (
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Generated Cover Letter</h2>
            <div className="bg-gray-50 p-4 rounded-lg">
              <pre className="whitespace-pre-wrap text-gray-800">{coverLetter}</pre>
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(coverLetter)}
              className="mt-4 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700"
            >
              Copy to Clipboard
            </button>
          </div>
        )}

        {/* Detailed ATS Analysis */}
        {atsDetails && atsDetails.strengths && (
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">📊 Detailed ATS Analysis</h2>
            
            {/* Subscores */}
            {atsDetails.contact_score && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{Math.round(atsDetails.contact_score)}</div>
                  <div className="text-sm text-gray-600">Contact Info</div>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{Math.round(atsDetails.formatting_score)}</div>
                  <div className="text-sm text-gray-600">Formatting</div>
                </div>
                <div className="text-center p-3 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">{Math.round(atsDetails.keywords_score)}</div>
                  <div className="text-sm text-gray-600">Keywords</div>
                </div>
                <div className="text-center p-3 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">{Math.round(atsDetails.experience_score)}</div>
                  <div className="text-sm text-gray-600">Experience</div>
                </div>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              {/* Strengths */}
              <div>
                <h3 className="font-semibold text-green-700 mb-2 flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Strengths
                </h3>
                <ul className="space-y-2">
                  {atsDetails.strengths.map((strength, index) => (
                    <li key={index} className="text-gray-700 flex items-start">
                      <span className="text-green-600 mr-2">✓</span>
                      {strength}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Weaknesses */}
              <div>
                <h3 className="font-semibold text-red-700 mb-2 flex items-center">
                  <XCircle className="h-5 w-5 mr-2" />
                  Areas to Improve
                </h3>
                <ul className="space-y-2">
                  {atsDetails.weaknesses && atsDetails.weaknesses.map((weakness, index) => (
                    <li key={index} className="text-gray-700 flex items-start">
                      <span className="text-red-600 mr-2">✗</span>
                      {weakness}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Suggestions */}
            {atsDetails.suggestions && atsDetails.suggestions.length > 0 && (
              <div className="mt-6 p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded">
                <h3 className="font-semibold text-yellow-800 mb-2">💡 Improvement Suggestions</h3>
                <ul className="space-y-2">
                  {atsDetails.suggestions.map((suggestion, index) => (
                    <li key={index} className="text-gray-700">{suggestion}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* AI Improvement Suggestions */}
        {improvements && (
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">🎯 AI Improvement Suggestions</h2>
            
            {improvements.overall_assessment && (
              <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                <p className="text-gray-800">{improvements.overall_assessment}</p>
              </div>
            )}

            {/* Critical Issues */}
            {improvements.critical_issues && improvements.critical_issues.length > 0 && (
              <div className="mb-6">
                <h3 className="font-semibold text-red-700 mb-3">🚨 Critical Issues to Fix</h3>
                <div className="space-y-2">
                  {improvements.critical_issues.map((issue, index) => (
                    <div key={index} className="p-3 bg-red-50 border-l-4 border-red-500 rounded">
                      <p className="text-gray-800">{issue}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Wins */}
            {improvements.quick_wins && improvements.quick_wins.length > 0 && (
              <div className="mb-6">
                <h3 className="font-semibold text-green-700 mb-3">⚡ Quick Wins</h3>
                <div className="space-y-2">
                  {improvements.quick_wins.map((win, index) => (
                    <div key={index} className="flex items-start p-3 bg-green-50 rounded">
                      <CheckCircle className="h-5 w-5 text-green-600 mr-2 mt-0.5" />
                      <p className="text-gray-800">{win}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section Feedback */}
            {improvements.section_feedback && (
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">📝 Section-by-Section Feedback</h3>
                <div className="space-y-3">
                  {Object.entries(improvements.section_feedback).map(([section, feedback]) => (
                    <div key={section} className="p-3 bg-gray-50 rounded">
                      <h4 className="font-medium text-gray-900 capitalize mb-1">{section}</h4>
                      <p className="text-gray-700 text-sm">{feedback}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Items */}
            {improvements.action_items && improvements.action_items.length > 0 && (
              <div className="p-4 bg-purple-50 border-l-4 border-purple-500 rounded">
                <h3 className="font-semibold text-purple-800 mb-3">✅ Action Items</h3>
                <ul className="space-y-2">
                  {improvements.action_items.map((item, index) => (
                    <li key={index} className="flex items-start text-gray-800">
                      <span className="font-bold mr-2">{index + 1}.</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Enhanced Job Match Results */}
        {showJobMatch && jobMatchResult && jobMatchResult.recommendations && (
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">🎯 Enhanced Job Match Analysis</h2>
            
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Match Score</h3>
                <div className="flex items-center">
                  <div className="text-3xl font-bold text-green-600 mr-4">
                    {jobMatchResult.match_score || 0}%
                  </div>
                  <div className="flex-1">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${jobMatchResult.match_score || 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
              
              {jobMatchResult.strengths && (
                <div>
                  <h3 className="font-semibold text-green-700 mb-2">Your Strengths</h3>
                  <ul className="space-y-1">
                    {jobMatchResult.strengths.map((strength, index) => (
                      <li key={index} className="text-sm text-gray-700 flex items-start">
                        <CheckCircle className="h-4 w-4 text-green-600 mr-2 mt-0.5" />
                        {strength}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
              {jobMatchResult.matching_skills && jobMatchResult.matching_skills.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Matching Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {jobMatchResult.matching_skills.map((skill, index) => (
                      <span key={index} className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              {jobMatchResult.missing_skills && jobMatchResult.missing_skills.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Skills Gap</h3>
                  <div className="flex flex-wrap gap-2">
                    {jobMatchResult.missing_skills.map((skill, index) => (
                      <span key={index} className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-sm">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {jobMatchResult.recommendations && jobMatchResult.recommendations.length > 0 && (
              <div className="p-4 bg-blue-50 border-l-4 border-blue-500 rounded">
                <h3 className="font-semibold text-blue-800 mb-3">💡 Recommendations</h3>
                <ul className="space-y-2">
                  {jobMatchResult.recommendations.map((rec, index) => (
                    <li key={index} className="text-gray-800">{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Rewrite Bullets Section */}
        {analysis && analysis.bullets && analysis.bullets.length > 0 && (
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {rewrittenBullets.length > 0 ? 'Enhanced Bullet Points' : 'Bullet Point Enhancement'}
            </h2>
            
            {rewrittenBullets.length > 0 ? (
              <div className="space-y-3 mb-4">
                {rewrittenBullets.map((bullet, index) => (
                  <div key={index} className="flex items-start">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-3 mt-0.5 flex-shrink-0" />
                    <p className="text-gray-800">{bullet}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 mb-4">
                Found {analysis.bullets.length} bullet point(s) in your resume. Click below to enhance them with AI.
              </p>
            )}
            
            <button
              onClick={rewriteBullets}
              disabled={loading}
              className="bg-orange-600 text-white py-2 px-4 rounded-lg hover:bg-orange-700 disabled:opacity-50 flex items-center"
            >
              <Brain className="h-4 w-4 mr-2" />
              {loading ? 'Rewriting...' : rewrittenBullets.length > 0 ? 'Rewrite Again' : 'Enhance Bullets'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Analyze;
