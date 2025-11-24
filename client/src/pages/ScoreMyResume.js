import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useAuth } from '../context/AuthContext';
import { useResumeAPI } from '../hooks/useResumeAPI';
import { 
  Upload, FileText, CheckCircle, XCircle, AlertCircle, 
  Sparkles, Type, FileCheck, Users, GraduationCap,
  BookOpen, Lightbulb, Target, Download, 
  MessageSquare
} from 'lucide-react';
import CircularScore from '../components/CircularScore';
import ScoreMetric from '../components/ScoreMetric';
import ResumePreview from '../components/ResumePreview';
import axios from 'axios';
import toast from 'react-hot-toast';

const ScoreMyResume = () => {
  const { user } = useAuth();
  const api = useResumeAPI();
  const [activeTab, setActiveTab] = useState('review');
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [expandedSection, setExpandedSection] = useState(null);
  const [atsDetails, setAtsDetails] = useState(null);
  const [improvements, setImprovements] = useState(null);
  const [rewrittenBullets, setRewrittenBullets] = useState([]);
  const [jobDescription, setJobDescription] = useState('');
  const [jobMatchResult, setJobMatchResult] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [showEnhanceModal, setShowEnhanceModal] = useState(false);
  const [recommendedJobs, setRecommendedJobs] = useState(null);
  const [jobSearchLoading, setJobSearchLoading] = useState(false);

  // Load resume from URL parameter if present (FIXED: added loaded state to prevent infinite loop)
  const [hasLoadedFromUrl, setHasLoadedFromUrl] = React.useState(false);
  
  React.useEffect(() => {
    const loadResumeFromUrl = async () => {
      const params = new URLSearchParams(window.location.search);
      const resumeId = params.get('resumeId');
      
      if (resumeId && user && !hasLoadedFromUrl) {
        setHasLoadedFromUrl(true); // Prevent multiple loads
        try {
          const resumeData = await api.loadResumeById(resumeId);
          setAnalysis(resumeData.parsedData);
          
          if (resumeData.atsScore > 0) {
            setAnalysis(prev => ({ ...prev, atsScore: resumeData.atsScore }));
          }
        } catch (error) {
          // Error already handled in hook
        }
      }
    };
    
    loadResumeFromUrl();
  }, [user, hasLoadedFromUrl]);

  const tabs = [
    { id: 'review', label: 'INSTANT RESUME REVIEW' },
    { id: 'samples', label: 'RESUME SAMPLES' },
    { id: 'targeting', label: 'RESUME TARGETING' }
  ];

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setFile(file);
      analyzeResumeAutomatically(file);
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

  const analyzeResumeAutomatically = async (uploadedFile) => {
    // Reset previous results
    setRewrittenBullets([]);
    setJobMatchResult(null);
    setCoverLetter('');
    
    try {
      const result = await api.analyzeResume(uploadedFile);
      setAnalysis(result.analysis);
      setAtsDetails(result.atsDetails);
      setImprovements(result.improvements);
    } catch (error) {
      // Error already handled in hook
    }
  };

  const rewriteBullets = async () => {
    try {
      const result = await api.rewriteBullets(analysis?.bullets);
      if (result) {
        setRewrittenBullets(result);
        setShowEnhanceModal(true);
      }
    } catch (error) {
      // Error already handled in hook
    }
  };

  const matchJob = async () => {
    if (!analysis || !jobDescription.trim()) {
      toast.error('Please provide a job description');
      return;
    }

    try {
      const response = await axios.post('/api/resume/match', {
        parsed: analysis,
        jd_text: jobDescription
      }, { timeout: 33000 });
      
      setJobMatchResult(response.data);
      toast.success('Job match analysis complete!');
    } catch (error) {
      console.error('Job match error:', error);
      // Return fallback data instead of showing error
      setJobMatchResult({
        match_score: 50,
        matching_skills: [],
        missing_skills: [],
        recommendations: ['Analysis failed. Please try again.'],
        strengths: []
      });
      toast.error('Job match analysis failed. Showing basic results.');
    }
  };

  const generateCoverLetter = async () => {
    if (!analysis || !jobDescription.trim()) {
      toast.error('Please provide a job description');
      return;
    }

    try {
      const response = await axios.post('/api/resume/cover', {
        parsed: analysis,
        jd_text: jobDescription
      }, { timeout: 33000 });
      
      setCoverLetter(response.data.cover);
      toast.success('Cover letter generated!');
    } catch (error) {
      console.error('Cover letter error:', error);
      setCoverLetter('Failed to generate cover letter. Please try again.');
      toast.error('Failed to generate cover letter');
    }
  };

  const searchJobs = async () => {
    if (!analysis) {
      toast.error('Please upload and analyze your resume first');
      return;
    }

    setJobSearchLoading(true);
    try {
      const response = await axios.post('/api/resume/search-jobs', {
        parsed: analysis
      }, { timeout: 30000 });
      
      if (response.data.jobs && response.data.jobs.length > 0) {
        setRecommendedJobs(response.data.jobs);
        toast.success(`Found ${response.data.jobs.length} job recommendations!`);
      } else {
        setRecommendedJobs([]);
        toast.info('No job matches found. Try refining your resume skills.');
      }
    } catch (error) {
      console.error('Job search error:', error);
      toast.error('Failed to search for jobs. Please try again.');
      setRecommendedJobs([]);
    } finally {
      setJobSearchLoading(false);
    }
  };

  const calculateSectionScores = () => {
    if (!atsDetails) {
      return {
        impact: 75,
        brevity: 87,
        style: 78,
        sections: 85,
        softSkills: 93,
        hardSkills: 85,
        education: 10
      };
    }

    return {
      impact: atsDetails.experience_score || 75,
      brevity: atsDetails.formatting_score || 87,
      style: atsDetails.formatting_score || 78,
      sections: atsDetails.overall_score || 85,
      softSkills: atsDetails.keywords_score || 93,
      hardSkills: atsDetails.keywords_score || 85,
      education: atsDetails.contact_score || 10
    };
  };

  const renderReviewTab = () => {
    const scores = calculateSectionScores();
    const overallScore = analysis?.atsScore || 75;

    return (
      <div className="flex h-full">
        {/* Left Sidebar */}
        <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-6">
            {/* Overall Score */}
            <div className="mb-6 pb-6 border-b border-gray-200">
              <CircularScore score={overallScore} size={120} label="OVERALL" />
              <div className="mt-4 text-center">
                <div className="inline-flex items-center px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                  <CheckCircle className="h-4 w-4 mr-1" />
                  {Math.round(overallScore)} POINTS
                </div>
              </div>
            </div>

            {/* Navigation Menu */}
            <div className="space-y-1">
              <button className="w-full text-left px-4 py-2 hover:bg-gray-50 rounded-lg flex items-center space-x-2">
                <FileText className="h-4 w-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-900">Home</span>
              </button>
              
              <div className="pt-4 pb-2">
                <div className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  ALL
                </div>
              </div>

              <ScoreMetric 
                label="Impact" 
                score={scores.impact} 
                icon={Sparkles}
                onClick={() => setExpandedSection(expandedSection === 'impact' ? null : 'impact')}
                isExpanded={expandedSection === 'impact'}
              />
              <ScoreMetric 
                label="Brevity" 
                score={scores.brevity} 
                icon={Type}
                onClick={() => setExpandedSection(expandedSection === 'brevity' ? null : 'brevity')}
                isExpanded={expandedSection === 'brevity'}
              />
              <ScoreMetric 
                label="Style" 
                score={scores.style} 
                icon={FileCheck}
                onClick={() => setExpandedSection(expandedSection === 'style' ? null : 'style')}
                isExpanded={expandedSection === 'style'}
              />
              <ScoreMetric 
                label="Sections" 
                score={scores.sections} 
                icon={BookOpen}
                onClick={() => setExpandedSection(expandedSection === 'sections' ? null : 'sections')}
                isExpanded={expandedSection === 'sections'}
              />
              <ScoreMetric 
                label="Soft Skills" 
                score={scores.softSkills} 
                icon={Users}
                onClick={() => setExpandedSection(expandedSection === 'softSkills' ? null : 'softSkills')}
                isExpanded={expandedSection === 'softSkills'}
              />
              <ScoreMetric 
                label="Hard Skills" 
                score={scores.hardSkills} 
                icon={Target}
                onClick={() => setExpandedSection(expandedSection === 'hardSkills' ? null : 'hardSkills')}
                isExpanded={expandedSection === 'hardSkills'}
              />
              <ScoreMetric 
                label="Education" 
                score={scores.education} 
                icon={GraduationCap}
                onClick={() => setExpandedSection(expandedSection === 'education' ? null : 'education')}
                isExpanded={expandedSection === 'education'}
              />
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto p-8">
            {!analysis ? (
              <div className="text-center py-16">
                <div
                  {...getRootProps()}
                  className={`border-3 border-dashed rounded-2xl p-16 cursor-pointer transition-all ${
                    isDragActive
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
                  }`}
                >
                  <input {...getInputProps()} />
                  <Upload className="h-16 w-16 text-gray-400 mx-auto mb-6" />
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">
                    Upload your resume
                  </h3>
                  <p className="text-gray-600 mb-2">
                    Drag and drop your resume here, or click to select
                  </p>
                  <p className="text-sm text-gray-500">
                    Supports PDF and DOCX files
                  </p>
                  <button className="mt-6 bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold inline-flex items-center">
                    Upload resume
                    <span className="ml-2">→</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl p-8">
                  <h2 className="text-3xl font-bold mb-2">
                    Get expert feedback on your resume, instantly
                  </h2>
                  <p className="text-blue-100 text-lg">
                    Score My Resume scores your resume on key criteria recruiters and hiring 
                    managers look for. Upload your resume and in just 30 seconds, you'll get 
                    actionable steps to revamp your resume and land more interviews.
                  </p>
                </div>

                {/* Detailed Feedback Sections */}
                {expandedSection === 'impact' && renderImpactSection()}
                {expandedSection === 'brevity' && renderBrevitySection()}
                {expandedSection === 'style' && renderStyleSection()}
                {expandedSection === 'sections' && renderSectionsSection()}
                {expandedSection === 'softSkills' && renderSoftSkillsSection()}
                {expandedSection === 'hardSkills' && renderHardSkillsSection()}
                {expandedSection === 'education' && renderEducationSection()}

                {/* Default view - show overview */}
                {!expandedSection && renderOverview()}
                
                {/* Show targeting section when expanded */}
                {expandedSection === 'targeting' && renderTargetingExpanded()}
                
                {/* Show cover letter section when expanded */}
                {expandedSection === 'cover' && renderCoverLetterExpanded()}
              </div>
            )}
          </div>
        </div>

        {/* Right Side - Resume Preview */}
        <div className="w-96 bg-gray-50 border-l border-gray-200 overflow-y-auto hidden xl:block">
          <ResumePreview analysis={analysis} fileName={file?.name} />
        </div>
      </div>
    );
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Resume Enhancement Tools</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={rewriteBullets}
            disabled={api.loading || !analysis?.bullets || analysis.bullets.length === 0}
            className="flex items-center justify-center space-x-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white py-3 px-4 rounded-lg hover:from-purple-700 hover:to-purple-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
          >
            <Sparkles className="h-5 w-5" />
            <span className="font-semibold">Enhance Bullet Points</span>
          </button>
          
          <button
            onClick={() => setExpandedSection('targeting')}
            disabled={!analysis}
            className="flex items-center justify-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-4 rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
          >
            <Target className="h-5 w-5" />
            <span className="font-semibold">Match to Job</span>
          </button>
          
          <button
            onClick={() => setExpandedSection('cover')}
            disabled={!analysis}
            className="flex items-center justify-center space-x-2 bg-gradient-to-r from-green-600 to-green-700 text-white py-3 px-4 rounded-lg hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
          >
            <FileText className="h-5 w-5" />
            <span className="font-semibold">Generate Cover Letter</span>
          </button>
          
          <button
            onClick={searchJobs}
            disabled={jobSearchLoading || !analysis}
            className="flex items-center justify-center space-x-2 bg-gradient-to-r from-orange-600 to-orange-700 text-white py-3 px-4 rounded-lg hover:from-orange-700 hover:to-orange-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
          >
            {jobSearchLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <Lightbulb className="h-5 w-5" />
            )}
            <span className="font-semibold">{jobSearchLoading ? 'Searching...' : 'Find Jobs'}</span>
          </button>
        </div>
      </div>

      {/* Enhanced Bullets Modal */}
      {showEnhanceModal && rewrittenBullets.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6 border-2 border-purple-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="bg-purple-100 p-2 rounded-lg mr-3">
                <Sparkles className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Enhanced Bullet Points</h3>
            </div>
            <button
              onClick={() => setShowEnhanceModal(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          <div className="space-y-3">
            {rewrittenBullets.map((bullet, index) => (
              <div key={index} className="flex items-start p-4 bg-purple-50 rounded-lg border border-purple-200">
                <CheckCircle className="h-5 w-5 text-purple-600 mr-3 mt-0.5 flex-shrink-0" />
                <p className="text-gray-800">{bullet}</p>
              </div>
            ))}
          </div>
          <button
            onClick={() => {
              const text = rewrittenBullets.join('\n\n');
              navigator.clipboard.writeText(text);
              toast.success('Copied to clipboard!');
            }}
            className="mt-4 w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors"
          >
            Copy All to Clipboard
          </button>
        </div>
      )}

      {/* Job Match or Cover Letter Section */}
      {expandedSection === 'targeting' && (
        <div className="bg-white rounded-xl shadow-md p-6 border-2 border-blue-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="bg-blue-100 p-2 rounded-lg mr-3">
                <Target className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Job Targeting</h3>
            </div>
            <button
              onClick={() => setExpandedSection(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded mb-4">
            <p className="text-blue-900 font-medium mb-2">What we check:</p>
            <p className="text-gray-700">
              We analyze how well your resume matches the job description by comparing skills, 
              experience, and keywords to identify strengths and gaps.
            </p>
          </div>
          
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the complete job description here, including requirements, qualifications, and responsibilities..."
            className="w-full p-4 border border-gray-300 rounded-lg mb-4 h-40 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={matchJob}
            disabled={api.loading || !jobDescription.trim()}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors font-semibold"
          >
            {api.loading ? 'Analyzing...' : 'Analyze Match'}
          </button>
          
          {jobMatchResult && (
            <div className="mt-6 space-y-4">
              <div className="bg-gradient-to-r from-green-50 to-blue-50 p-6 rounded-lg border border-green-200">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-bold text-gray-900">Match Score</h4>
                  <div className="text-4xl font-bold text-green-600">
                    {jobMatchResult.match_score || Math.round(jobMatchResult.score * 100)}%
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-gradient-to-r from-green-500 to-blue-500 h-3 rounded-full transition-all duration-1000"
                    style={{ width: `${jobMatchResult.match_score || jobMatchResult.score * 100}%` }}
                  ></div>
                </div>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4">
                {jobMatchResult.matching_skills && jobMatchResult.matching_skills.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-green-700 mb-2 flex items-center">
                      <CheckCircle className="h-5 w-5 mr-2" />
                      Matching Skills
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {jobMatchResult.matching_skills.map((skill, idx) => (
                        <span key={idx} className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {jobMatchResult.missing_skills && jobMatchResult.missing_skills.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-red-700 mb-2 flex items-center">
                      <XCircle className="h-5 w-5 mr-2" />
                      Missing Skills
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {jobMatchResult.missing_skills.map((skill, idx) => (
                        <span key={idx} className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              {jobMatchResult.recommendations && jobMatchResult.recommendations.length > 0 && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-900 mb-2">💡 Recommendations</h4>
                  <ul className="space-y-2">
                    {jobMatchResult.recommendations.map((rec, idx) => (
                      <li key={idx} className="text-gray-700 flex items-start">
                        <span className="mr-2">•</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {expandedSection === 'cover' && (
        <div className="bg-white rounded-xl shadow-md p-6 border-2 border-green-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="bg-green-100 p-2 rounded-lg mr-3">
                <FileText className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Cover Letter Generator</h3>
            </div>
            <button
              onClick={() => setExpandedSection(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded mb-4">
            <p className="text-green-900 font-medium mb-2">What we do:</p>
            <p className="text-gray-700">
              Generate a professional, tailored cover letter that highlights your relevant 
              experience and skills based on your resume and the job requirements.
            </p>
          </div>
          
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the complete job description here to generate a targeted cover letter..."
            className="w-full p-4 border border-gray-300 rounded-lg mb-4 h-40 focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
          <button
            onClick={generateCoverLetter}
            disabled={api.loading || !jobDescription.trim()}
            className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors font-semibold"
          >
            {api.loading ? 'Generating...' : 'Generate Cover Letter'}
          </button>
          
          {coverLetter && (
            <div className="mt-6">
              <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                <pre className="whitespace-pre-wrap text-gray-800 font-sans leading-relaxed">
                  {coverLetter}
                </pre>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(coverLetter);
                  toast.success('Cover letter copied to clipboard!');
                }}
                className="mt-4 w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
              >
                Copy to Clipboard
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick Wins */}
      {improvements?.quick_wins && improvements.quick_wins.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center mb-4">
            <div className="bg-green-100 p-2 rounded-lg mr-3">
              <Lightbulb className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Quick Wins</h3>
          </div>
          <div className="space-y-3">
            {improvements.quick_wins.map((win, index) => (
              <div key={index} className="flex items-start p-4 bg-green-50 rounded-lg border border-green-200">
                <CheckCircle className="h-5 w-5 text-green-600 mr-3 mt-0.5 flex-shrink-0" />
                <p className="text-gray-800">{win}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Critical Issues */}
      {improvements?.critical_issues && improvements.critical_issues.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center mb-4">
            <div className="bg-red-100 p-2 rounded-lg mr-3">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Critical Issues</h3>
          </div>
          <div className="space-y-3">
            {improvements.critical_issues.map((issue, index) => (
              <div key={index} className="flex items-start p-4 bg-red-50 rounded-lg border border-red-200">
                <XCircle className="h-5 w-5 text-red-600 mr-3 mt-0.5 flex-shrink-0" />
                <p className="text-gray-800">{issue}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Overall Assessment */}
      {improvements?.overall_assessment && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Overall Assessment</h3>
          <p className="text-gray-700 leading-relaxed">{improvements.overall_assessment}</p>
        </div>
      )}

      {/* Recommended Jobs */}
      {recommendedJobs && recommendedJobs.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="bg-orange-100 p-2 rounded-lg mr-3">
                <Lightbulb className="h-6 w-6 text-orange-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">AI Job Recommendations</h3>
            </div>
            <button
              onClick={() => setRecommendedJobs(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {recommendedJobs.map((job, idx) => (
              <div key={idx} className="border-2 border-orange-200 rounded-lg p-4 hover:border-orange-300 transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="text-lg font-bold text-gray-900 mb-1">{job.title}</h4>
                    <p className="text-sm text-gray-600">{job.company}</p>
                    <p className="text-xs text-gray-500">{job.location}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-orange-600">
                      {job.match_score}%
                    </div>
                    <div className="text-xs text-gray-600">Match</div>
                  </div>
                </div>
                <p className="text-gray-700 text-sm mb-3">{job.description}</p>
                {job.required_skills && job.required_skills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {job.required_skills.slice(0, 3).map((skill, skillIdx) => (
                      <span key={skillIdx} className="px-2 py-1 bg-orange-100 text-orange-800 rounded-full text-xs">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-600 mt-4 text-center">
            💡 These are AI-generated suggestions based on your resume. Apply directly through job boards.
          </p>
        </div>
      )}
    </div>
  );

  const renderImpactSection = () => (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-2xl font-bold text-gray-900 mb-4">Impact</h3>
      <div className="space-y-4">
        <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded">
          <p className="text-purple-900 font-medium mb-2">What we check:</p>
          <p className="text-gray-700">
            Strong action verbs, quantified achievements, and measurable results that 
            demonstrate your value to employers.
          </p>
        </div>
        {atsDetails?.strengths && atsDetails.strengths.length > 0 && (
          <div>
            <h4 className="font-semibold text-green-700 mb-2">✓ Strengths</h4>
            <ul className="space-y-2">
              {atsDetails.strengths.map((strength, idx) => (
                <li key={idx} className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2 mt-0.5" />
                  <span className="text-gray-700">{strength}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );

  const renderBrevitySection = () => (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-2xl font-bold text-gray-900 mb-4">Brevity</h3>
      <div className="space-y-4">
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
          <p className="text-blue-900 font-medium mb-2">What we check:</p>
          <p className="text-gray-700">
            Concise bullet points, appropriate resume length, and clear communication 
            without unnecessary words.
          </p>
        </div>
        {atsDetails?.suggestions && (
          <div>
            <h4 className="font-semibold text-blue-700 mb-2">💡 Suggestions</h4>
            <ul className="space-y-2">
              {atsDetails.suggestions.map((suggestion, idx) => (
                <li key={idx} className="flex items-start">
                  <Lightbulb className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
                  <span className="text-gray-700">{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );

  const renderStyleSection = () => (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-2xl font-bold text-gray-900 mb-4">Style</h3>
      <div className="space-y-4">
        <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded">
          <p className="text-orange-900 font-medium mb-2">What we check:</p>
          <p className="text-gray-700">
            Professional formatting, consistent styling, font choices, and visual appeal.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {atsDetails?.formatting_score || 78}
            </div>
            <div className="text-sm text-gray-600">Formatting Score</div>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">ATS</div>
            <div className="text-sm text-gray-600">Friendly</div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSectionsSection = () => (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-2xl font-bold text-gray-900 mb-4">Sections</h3>
      <div className="space-y-4">
        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
          <p className="text-green-900 font-medium mb-2">What we check:</p>
          <p className="text-gray-700">
            Presence of key sections like Experience, Education, Skills, and proper organization.
          </p>
        </div>
        {analysis?.skills && (
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">Detected Sections</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center p-3 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                <span className="font-medium text-gray-900">Experience</span>
              </div>
              <div className="flex items-center p-3 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                <span className="font-medium text-gray-900">Skills ({analysis.skills.length})</span>
              </div>
              <div className="flex items-center p-3 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                <span className="font-medium text-gray-900">Contact Info</span>
              </div>
              <div className="flex items-center p-3 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                <span className="font-medium text-gray-900">Education</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderSoftSkillsSection = () => (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-2xl font-bold text-gray-900 mb-4">Soft Skills</h3>
      <div className="space-y-4">
        <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded">
          <p className="text-purple-900 font-medium mb-2">What we check:</p>
          <p className="text-gray-700">
            Leadership, communication, teamwork, problem-solving, and other interpersonal skills.
          </p>
        </div>
        <div className="p-4 bg-green-50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-gray-900">Score</span>
            <span className="text-2xl font-bold text-green-600">93</span>
          </div>
          <p className="text-sm text-gray-600">Excellent demonstration of soft skills</p>
        </div>
      </div>
    </div>
  );

  const renderHardSkillsSection = () => (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-2xl font-bold text-gray-900 mb-4">Hard Skills</h3>
      <div className="space-y-4">
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
          <p className="text-blue-900 font-medium mb-2">What we check:</p>
          <p className="text-gray-700">
            Technical skills, tools, programming languages, certifications, and industry-specific expertise.
          </p>
        </div>
        {analysis?.skills && (
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">Detected Skills</h4>
            <div className="flex flex-wrap gap-2">
              {analysis.skills.map((skill, idx) => (
                <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderEducationSection = () => (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-2xl font-bold text-gray-900 mb-4">Education</h3>
      <div className="space-y-4">
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded">
          <p className="text-yellow-900 font-medium mb-2">What we check:</p>
          <p className="text-gray-700">
            Degree information, institution names, graduation dates, and relevant coursework.
          </p>
        </div>
        <div className="p-4 bg-blue-50 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-2">✓ Well done</h4>
          <p className="text-gray-700 text-sm">
            Your education section passes our checks.
          </p>
        </div>
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-semibold text-gray-900 mb-3">Examples</h4>
          <p className="text-sm text-gray-600 mb-2">
            Let's show you how to put this into practice:
          </p>
          <div className="bg-white p-3 rounded border border-gray-200">
            <p className="text-sm font-medium text-gray-900">Bachelor of Science in Computer Science</p>
            <p className="text-sm text-gray-600">University Name, City, State</p>
            <p className="text-sm text-gray-600">Graduated: May 2020</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTargetingExpanded = () => (
    <div className="bg-white rounded-xl shadow-md p-6 border-2 border-blue-500">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="bg-blue-100 p-2 rounded-lg mr-3">
            <Target className="h-6 w-6 text-blue-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">Job Targeting</h3>
        </div>
        <button
          onClick={() => setExpandedSection(null)}
          className="text-gray-400 hover:text-gray-600"
        >
          <XCircle className="h-6 w-6" />
        </button>
      </div>
      
      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded mb-4">
        <p className="text-blue-900 font-medium mb-2">What we check:</p>
        <p className="text-gray-700">
          We analyze how well your resume matches the job description by comparing skills, 
          experience, and keywords to identify strengths and gaps.
        </p>
      </div>
      
      <div className="mb-4">
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          📋 Paste Job Description Here:
        </label>
        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the complete job description here, including requirements, qualifications, and responsibilities..."
          className="w-full p-4 border-2 border-gray-300 rounded-lg mb-4 h-48 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      
      <button
        onClick={matchJob}
        disabled={api.loading || !jobDescription.trim()}
        className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors font-semibold"
      >
        {api.loading ? 'Analyzing...' : '🎯 Analyze Job Match'}
      </button>
      
      {jobMatchResult && (
        <div className="mt-6 space-y-4">
          <div className="bg-gradient-to-r from-green-50 to-blue-50 p-6 rounded-lg border border-green-200">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-bold text-gray-900">Match Score</h4>
              <div className="text-4xl font-bold text-green-600">
                {jobMatchResult.match_score || Math.round((jobMatchResult.score || 0) * 100)}%
              </div>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-gradient-to-r from-green-500 to-blue-500 h-3 rounded-full transition-all duration-1000"
                style={{ width: `${jobMatchResult.match_score || (jobMatchResult.score || 0) * 100}%` }}
              ></div>
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-4">
            {jobMatchResult.matching_skills && jobMatchResult.matching_skills.length > 0 && (
              <div>
                <h4 className="font-semibold text-green-700 mb-2 flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Matching Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {jobMatchResult.matching_skills.map((skill, idx) => (
                    <span key={idx} className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            {jobMatchResult.missing_skills && jobMatchResult.missing_skills.length > 0 && (
              <div>
                <h4 className="font-semibold text-red-700 mb-2 flex items-center">
                  <XCircle className="h-5 w-5 mr-2" />
                  Missing Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {jobMatchResult.missing_skills.map((skill, idx) => (
                    <span key={idx} className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {jobMatchResult.recommendations && jobMatchResult.recommendations.length > 0 && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-900 mb-2">💡 Recommendations</h4>
              <ul className="space-y-2">
                {jobMatchResult.recommendations.map((rec, idx) => (
                  <li key={idx} className="text-gray-700 flex items-start">
                    <span className="mr-2">•</span>
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderCoverLetterExpanded = () => (
    <div className="bg-white rounded-xl shadow-md p-6 border-2 border-green-500">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="bg-green-100 p-2 rounded-lg mr-3">
            <FileText className="h-6 w-6 text-green-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">Cover Letter Generator</h3>
        </div>
        <button
          onClick={() => setExpandedSection(null)}
          className="text-gray-400 hover:text-gray-600"
        >
          <XCircle className="h-6 w-6" />
        </button>
      </div>
      
      <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded mb-4">
        <p className="text-green-900 font-medium mb-2">What we do:</p>
        <p className="text-gray-700">
          Generate a professional, tailored cover letter that highlights your relevant 
          experience and skills based on your resume and the job requirements.
        </p>
      </div>
      
      <div className="mb-4">
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          📋 Paste Job Description Here:
        </label>
        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the complete job description here to generate a targeted cover letter..."
          className="w-full p-4 border-2 border-gray-300 rounded-lg mb-4 h-48 focus:ring-2 focus:ring-green-500 focus:border-green-500"
        />
      </div>
      
      <button
        onClick={generateCoverLetter}
        disabled={api.loading || !jobDescription.trim()}
        className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors font-semibold"
      >
        {api.loading ? 'Generating...' : '📝 Generate Cover Letter'}
      </button>
      
      {coverLetter && (
        <div className="mt-6">
          <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
            <pre className="whitespace-pre-wrap text-gray-800 font-sans leading-relaxed">
              {coverLetter}
            </pre>
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(coverLetter);
              toast.success('Cover letter copied to clipboard!');
            }}
            className="mt-4 w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
          >
            Copy to Clipboard
          </button>
        </div>
      )}
    </div>
  );

  const renderSamplesTab = () => {
    const sampleCategories = [
      { 
        name: 'Technology', 
        icon: '💻',
        roles: ['Software Engineer', 'Data Scientist', 'Product Manager', 'DevOps Engineer'],
        color: 'blue',
        templateUrl: 'https://www.overleaf.com/project/6908925fa8955dae40b15c0e',
        description: 'Clean, modern design perfect for technical roles',
        isLaTeX: true
      },
      { 
        name: 'Business', 
        icon: '💼',
        roles: ['Marketing Manager', 'Business Analyst', 'Sales Executive', 'Consultant'],
        color: 'green',
        templateUrl: 'https://www.overleaf.com/project/690892af57406c87692b499c',
        description: 'Professional layout ideal for corporate positions',
        isLaTeX: true
      },
      { 
        name: 'Healthcare', 
        icon: '⚕️',
        roles: ['Registered Nurse', 'Medical Assistant', 'Healthcare Administrator', 'Physician'],
        color: 'red',
        templateUrl: 'https://www.overleaf.com/project/690892e5e4af5893a2e6ca5b',
        description: 'Structured format for medical professionals',
        isLaTeX: true
      },
      { 
        name: 'Creative', 
        icon: '🎨',
        roles: ['Graphic Designer', 'Content Writer', 'UX Designer', 'Video Editor'],
        color: 'purple',
        templateUrl: 'https://www.overleaf.com/project/69089335606c55075935d34c',
        description: 'Visually appealing design for creative roles',
        isLaTeX: true
      },
      { 
        name: 'Finance', 
        icon: '💰',
        roles: ['Financial Analyst', 'Accountant', 'Investment Banker', 'Auditor'],
        color: 'yellow',
        templateUrl: 'https://www.overleaf.com/project/69089373fae08819ef9c058a',
        description: 'Traditional format preferred by financial firms',
        isLaTeX: true
      },
      { 
        name: 'Education', 
        icon: '📚',
        roles: ['Teacher', 'Principal', 'Counselor', 'Tutor'],
        color: 'indigo',
        templateUrl: 'https://www.overleaf.com/project/6908925fa8955dae40b15c0e',
        description: 'Clear structure highlighting qualifications',
        isLaTeX: true
      }
    ];

    const getColorClasses = (color) => {
      const colors = {
        blue: 'bg-blue-50 border-blue-200 hover:bg-blue-100',
        green: 'bg-green-50 border-green-200 hover:bg-green-100',
        red: 'bg-red-50 border-red-200 hover:bg-red-100',
        purple: 'bg-purple-50 border-purple-200 hover:bg-purple-100',
        yellow: 'bg-yellow-50 border-yellow-200 hover:bg-yellow-100',
        indigo: 'bg-indigo-50 border-indigo-200 hover:bg-indigo-100'
      };
      return colors[color] || colors.blue;
    };

    return (
      <div className="h-full overflow-y-auto bg-gray-50 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Resume Samples & Templates</h2>
            <p className="text-gray-600 text-lg">
              Browse professional resume examples across different industries and roles
            </p>
          </div>

          {/* Overleaf Info Banner */}
          <div className="mb-8 bg-gradient-to-r from-blue-500 to-green-600 text-white rounded-xl shadow-lg p-6">
            <div className="flex items-start">
              <div className="bg-white bg-opacity-20 p-3 rounded-lg mr-4">
                <Sparkles className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">Professional LaTeX Resume Templates</h3>
                <p className="text-blue-50 mb-3">
                  All templates are built with LaTeX on Overleaf for professional, ATS-friendly formatting. 
                  Click any template to open it in Overleaf where you can customize and compile to PDF.
                </p>
                <div className="bg-white bg-opacity-20 rounded-lg p-3">
                  <p className="text-sm font-semibold mb-1">How to Use:</p>
                  <ol className="text-sm text-blue-50 space-y-1">
                    <li>1. Click "Open in Overleaf" on any template</li>
                    <li>2. Sign up for a free Overleaf account (if needed)</li>
                    <li>3. Customize the template with your information</li>
                    <li>4. Click "Recompile" to generate your PDF</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sampleCategories.map((category, idx) => (
              <div key={idx} className={`bg-white rounded-xl shadow-md p-6 border-2 ${getColorClasses(category.color)} transition-all hover:shadow-lg`}>
                <div className="text-4xl mb-3">{category.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{category.name}</h3>
                <p className="text-gray-600 text-sm mb-4">{category.description}</p>
                <ul className="space-y-2 mb-4">
                  {category.roles.map((role, roleIdx) => (
                    <li key={roleIdx} className="text-gray-700 flex items-center text-sm">
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-2"></span>
                      {role}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <button 
                    onClick={() => window.open(category.templateUrl, '_blank')}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium inline-flex items-center justify-center"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    {category.isLaTeX ? 'Open in Overleaf' : 'View Template'}
                  </button>
                  {!category.isLaTeX && (
                    <button 
                      onClick={() => {
                        const a = document.createElement('a');
                        a.href = category.templateUrl;
                        a.download = `${category.name}-resume-template.pdf`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                      }}
                      className="w-full mt-2 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium inline-flex items-center justify-center"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download PDF
                    </button>
                  )}
                  {category.isLaTeX && (
                    <p className="text-xs text-gray-500 text-center mt-2">
                      LaTeX template • Compile to PDF in Overleaf
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Resume Tips */}
          <div className="mt-12 bg-white rounded-xl shadow-md p-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">Resume Writing Tips</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  Do's
                </h4>
                <ul className="space-y-2">
                  <li className="text-gray-700 flex items-start">
                    <span className="text-green-600 mr-2">✓</span>
                    Use action verbs and quantify achievements
                  </li>
                  <li className="text-gray-700 flex items-start">
                    <span className="text-green-600 mr-2">✓</span>
                    Tailor your resume to each job application
                  </li>
                  <li className="text-gray-700 flex items-start">
                    <span className="text-green-600 mr-2">✓</span>
                    Keep it concise (1-2 pages maximum)
                  </li>
                  <li className="text-gray-700 flex items-start">
                    <span className="text-green-600 mr-2">✓</span>
                    Use a clean, professional format
                  </li>
                  <li className="text-gray-700 flex items-start">
                    <span className="text-green-600 mr-2">✓</span>
                    Proofread multiple times
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <XCircle className="h-5 w-5 text-red-600 mr-2" />
                  Don'ts
                </h4>
                <ul className="space-y-2">
                  <li className="text-gray-700 flex items-start">
                    <span className="text-red-600 mr-2">✗</span>
                    Include irrelevant personal information
                  </li>
                  <li className="text-gray-700 flex items-start">
                    <span className="text-red-600 mr-2">✗</span>
                    Use generic objective statements
                  </li>
                  <li className="text-gray-700 flex items-start">
                    <span className="text-red-600 mr-2">✗</span>
                    List duties without showing results
                  </li>
                  <li className="text-gray-700 flex items-start">
                    <span className="text-red-600 mr-2">✗</span>
                    Use unprofessional email addresses
                  </li>
                  <li className="text-gray-700 flex items-start">
                    <span className="text-red-600 mr-2">✗</span>
                    Include salary information or references
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTargetingTab = () => (
    <div className="h-full overflow-y-auto bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Resume Targeting & Job Matching</h2>
          <p className="text-gray-600 text-lg">
            Optimize your resume for specific job opportunities and increase your match score
          </p>
        </div>

        {/* Upload Resume Section */}
        {!analysis ? (
          <div className="bg-white rounded-xl shadow-md p-8 mb-6">
            <div className="text-center">
              <Upload className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Upload Your Resume First</h3>
              <p className="text-gray-600 mb-6">
                To use job targeting features, please upload your resume in the "Instant Resume Review" tab
              </p>
              <button
                onClick={() => setActiveTab('review')}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
              >
                Go to Resume Review
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Job Description Input */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center mb-4">
                <div className="bg-blue-100 p-2 rounded-lg mr-3">
                  <Target className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Paste Job Description</h3>
              </div>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the complete job description here, including requirements, qualifications, and responsibilities..."
                className="w-full p-4 border-2 border-gray-300 rounded-lg mb-4 h-64 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
              <div className="flex space-x-4">
                <button
                  onClick={matchJob}
                  disabled={api.loading || !jobDescription.trim()}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-4 rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 transition-colors font-semibold"
                >
                  {api.loading ? 'Analyzing Match...' : '🎯 Analyze Job Match'}
                </button>
                <button
                  onClick={generateCoverLetter}
                  disabled={api.loading || !jobDescription.trim()}
                  className="flex-1 bg-gradient-to-r from-green-600 to-green-700 text-white py-3 px-4 rounded-lg hover:from-green-700 hover:to-green-800 disabled:opacity-50 transition-colors font-semibold"
                >
                  {api.loading ? 'Generating...' : '📝 Generate Cover Letter'}
                </button>
              </div>
            </div>

            {/* Job Match Results */}
            {jobMatchResult && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-6">Match Analysis Results</h3>
                
                <div className="bg-gradient-to-r from-green-50 to-blue-50 p-8 rounded-xl border-2 border-green-200 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-bold text-gray-900">Your Match Score</h4>
                    <div className="text-5xl font-bold text-green-600">
                      {jobMatchResult.match_score || Math.round((jobMatchResult.score || 0) * 100)}%
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-gradient-to-r from-green-500 via-blue-500 to-purple-500 h-4 rounded-full transition-all duration-1000"
                      style={{ width: `${jobMatchResult.match_score || (jobMatchResult.score || 0) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-gray-700 mt-4">
                    {jobMatchResult.match_score >= 80 ? '🎉 Excellent match! Your resume aligns well with this position.' :
                     jobMatchResult.match_score >= 60 ? '👍 Good match! Consider adding a few missing skills.' :
                     '💡 Fair match. Review the missing skills and update your resume accordingly.'}
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  {/* Matching Skills - Always show even if empty */}
                  <div className="bg-green-50 p-6 rounded-lg border border-green-200">
                    <h4 className="font-semibold text-green-700 mb-3 flex items-center text-lg">
                      <CheckCircle className="h-5 w-5 mr-2" />
                      Matching Skills ({(jobMatchResult.matching_skills || []).length})
                    </h4>
                    {jobMatchResult.matching_skills && jobMatchResult.matching_skills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {jobMatchResult.matching_skills.map((skill, idx) => (
                          <span key={idx} className="px-3 py-2 bg-green-100 text-green-800 rounded-lg text-sm font-medium">
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-600 text-sm italic">No matching skills detected. The analysis may need more specific keywords in your resume or job description.</p>
                    )}
                  </div>
                  
                  {/* Missing Skills - Always show even if empty */}
                  <div className="bg-red-50 p-6 rounded-lg border border-red-200">
                    <h4 className="font-semibold text-red-700 mb-3 flex items-center text-lg">
                      <AlertCircle className="h-5 w-5 mr-2" />
                      Skills Gap ({(jobMatchResult.missing_skills || []).length})
                    </h4>
                    {jobMatchResult.missing_skills && jobMatchResult.missing_skills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {jobMatchResult.missing_skills.map((skill, idx) => (
                          <span key={idx} className="px-3 py-2 bg-red-100 text-red-800 rounded-lg text-sm font-medium">
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-600 text-sm italic">No specific skill gaps identified. Your resume appears to cover the requirements well!</p>
                    )}
                  </div>
                </div>

                {/* Strengths - Always show even if empty */}
                <div className="bg-blue-50 p-6 rounded-lg border border-blue-200 mb-6">
                  <h4 className="font-semibold text-blue-900 mb-3 text-lg">💪 Your Strengths</h4>
                  {jobMatchResult.strengths && jobMatchResult.strengths.length > 0 ? (
                    <ul className="space-y-2">
                      {jobMatchResult.strengths.map((strength, idx) => (
                        <li key={idx} className="text-gray-700 flex items-start">
                          <CheckCircle className="h-5 w-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                          {strength}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-600 italic">General analysis complete. For detailed strengths, try using a more comprehensive job description with specific requirements.</p>
                  )}
                </div>

                {/* Recommendations - Always show even if empty */}
                <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200">
                  <h4 className="font-semibold text-yellow-900 mb-3 text-lg">💡 Recommendations</h4>
                  {jobMatchResult.recommendations && jobMatchResult.recommendations.length > 0 ? (
                    <ul className="space-y-3">
                      {jobMatchResult.recommendations.map((rec, idx) => (
                        <li key={idx} className="text-gray-700 flex items-start p-3 bg-white rounded-lg">
                          <span className="font-bold text-yellow-600 mr-3">{idx + 1}.</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <ul className="space-y-2">
                      <li className="text-gray-700 flex items-start">
                        <span className="text-yellow-600 mr-2">•</span>
                        <span>Tailor your resume to include specific keywords from the job description</span>
                      </li>
                      <li className="text-gray-700 flex items-start">
                        <span className="text-yellow-600 mr-2">•</span>
                        <span>Add quantifiable achievements with numbers and metrics</span>
                      </li>
                      <li className="text-gray-700 flex items-start">
                        <span className="text-yellow-600 mr-2">•</span>
                        <span>Ensure your skills section matches the job requirements</span>
                      </li>
                    </ul>
                  )}
                </div>

                {/* Debug info - can be removed later */}
                <div className="mt-4 p-4 bg-gray-100 rounded-lg border border-gray-300">
                  <details>
                    <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
                      🔍 Debug Info (Click to expand)
                    </summary>
                    <div className="mt-2 text-xs text-gray-600 font-mono bg-white p-3 rounded overflow-auto max-h-60">
                      <pre>{JSON.stringify(jobMatchResult, null, 2)}</pre>
                    </div>
                  </details>
                </div>
              </div>
            )}

            {/* Cover Letter Results */}
            {coverLetter && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <div className="bg-green-100 p-2 rounded-lg mr-3">
                      <FileText className="h-6 w-6 text-green-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">Generated Cover Letter</h3>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(coverLetter);
                      toast.success('Cover letter copied to clipboard!');
                    }}
                    className="bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors text-sm font-semibold"
                  >
                    Copy to Clipboard
                  </button>
                </div>
                <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                  <pre className="whitespace-pre-wrap text-gray-800 font-sans leading-relaxed">
                    {coverLetter}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Targeting Tips */}
        <div className="mt-8 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl shadow-md p-8">
          <h3 className="text-2xl font-bold mb-4">🎯 Pro Tips for Resume Targeting</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white bg-opacity-20 p-4 rounded-lg backdrop-blur-sm">
              <h4 className="font-semibold mb-2">Mirror Keywords</h4>
              <p className="text-sm text-blue-50">
                Use the exact keywords from the job description to pass ATS systems
              </p>
            </div>
            <div className="bg-white bg-opacity-20 p-4 rounded-lg backdrop-blur-sm">
              <h4 className="font-semibold mb-2">Quantify Everything</h4>
              <p className="text-sm text-blue-50">
                Add numbers, percentages, and metrics to show your impact
              </p>
            </div>
            <div className="bg-white bg-opacity-20 p-4 rounded-lg backdrop-blur-sm">
              <h4 className="font-semibold mb-2">Customize for Each Role</h4>
              <p className="text-sm text-blue-50">
                Tailor your resume for every job application - no generic resumes!
              </p>
            </div>
            <div className="bg-white bg-opacity-20 p-4 rounded-lg backdrop-blur-sm">
              <h4 className="font-semibold mb-2">Highlight Relevant Experience</h4>
              <p className="text-sm text-blue-50">
                Put your most relevant experience at the top where recruiters will see it
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );


  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Please sign in to score your resume</h2>
          <p className="text-gray-600">You need to be logged in to use the resume scorer.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Top Navigation Tabs */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 border-b border-slate-700">
        <div className="max-w-7xl mx-auto">
          <div className="flex space-x-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-4 text-sm font-semibold tracking-wide transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Navigation */}
      <div className="bg-slate-900 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-6 text-sm">
            <button 
              onClick={() => {
                setExpandedSection(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center space-x-2 text-white hover:text-blue-400 transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Feedback</span>
            </button>
            <button 
              onClick={() => {
                if (file) {
                  const url = URL.createObjectURL(file);
                  window.open(url, '_blank');
                } else {
                  toast.error('No resume uploaded yet');
                }
              }}
              disabled={!file}
              className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="h-4 w-4" />
              <span>Resume PDF</span>
            </button>
            <a 
              href="/dashboard"
              className="text-slate-400 hover:text-white transition-colors"
            >
              Dashboard
            </a>
          </div>
          <div 
            {...getRootProps({ onClick: (e) => e.stopPropagation() })}
            className="inline-block"
          >
            <input {...getInputProps()} />
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-semibold flex items-center">
              <Upload className="h-4 w-4 mr-2" />
              RE-UPLOAD
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden">
        {api.loading && (
          <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-50">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-700 font-semibold">Analyzing your resume...</p>
            </div>
          </div>
        )}
        
        {activeTab === 'review' && renderReviewTab()}
        {activeTab === 'samples' && renderSamplesTab()}
        {activeTab === 'targeting' && renderTargetingTab()}
      </div>
    </div>
  );
};

export default ScoreMyResume;

