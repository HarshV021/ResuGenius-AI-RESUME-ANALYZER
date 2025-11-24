import { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

export const useResumeAPI = () => {
  const [loading, setLoading] = useState(false);

  const analyzeResume = async (file) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);

      // 1. Analyze resume
      const analyzeResponse = await axios.post('/api/resume/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const resumeData = analyzeResponse.data;

      // 2. Get ATS score
      const atsResponse = await axios.post('/api/resume/ats', {
        parsed: resumeData,
        resumeId: resumeData._id
      });
      const score = atsResponse.data.overall_score || atsResponse.data.score || 0;
      
      // 3. Get improvements
      const improvementsResponse = await axios.post('/api/resume/improvements', {
        parsed: resumeData
      });

      toast.success('Resume analyzed successfully!');
      
      return {
        analysis: { ...resumeData, atsScore: score },
        atsDetails: atsResponse.data,
        improvements: improvementsResponse.data
      };
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Failed to analyze resume. Please try again.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const rewriteBullets = async (bullets) => {
    if (!bullets || bullets.length === 0) {
      toast.error('No bullet points found to enhance');
      return null;
    }

    setLoading(true);
    const timeoutId = setTimeout(() => {
      setLoading(false);
      toast.error('Enhancement is taking too long. Please try again.');
    }, 35000);

    try {
      const response = await axios.post('/api/resume/rewrite', { bullets }, { timeout: 33000 });
      clearTimeout(timeoutId);
      toast.success('Bullet points enhanced!');
      return response.data.result;
    } catch (error) {
      clearTimeout(timeoutId);
      console.error('Rewrite error:', error);
      
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        toast.error('Enhancement took too long. The AI service may be slow.');
      } else {
        toast.error('Failed to enhance bullet points. Please try again.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  const matchJob = async (analysis, jobDescription) => {
    if (!analysis || !jobDescription.trim()) {
      toast.error('Please provide a job description');
      return null;
    }

    console.log('🎯 Starting job match analysis...');
    setLoading(true);
    
    const timeoutId = setTimeout(() => {
      setLoading(false);
      toast.error('Job matching is taking too long.');
    }, 35000);

    try {
      const response = await axios.post('/api/resume/match', {
        parsed: analysis,
        jd_text: jobDescription
      }, { timeout: 33000 });
      
      clearTimeout(timeoutId);
      console.log('✅ Job match response:', response.data);
      toast.success('Job match analysis complete!');
      return response.data;
    } catch (error) {
      clearTimeout(timeoutId);
      console.error('❌ Job match error:', error);
      
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        toast.error('Analysis took too long. Try a shorter job description.');
        return {
          match_score: 50,
          matching_skills: [],
          missing_skills: [],
          recommendations: ['Analysis timed out. Please try again with a shorter job description.'],
          strengths: []
        };
      } else {
        toast.error('Failed to analyze job match. Please try again.');
        return {
          match_score: 50,
          matching_skills: [],
          missing_skills: [],
          recommendations: ['Unable to complete analysis. Please try again.'],
          strengths: []
        };
      }
    } finally {
      setLoading(false);
    }
  };

  const generateCoverLetter = async (analysis, jobDescription) => {
    if (!analysis || !jobDescription.trim()) {
      toast.error('Please provide a job description');
      return null;
    }

    setLoading(true);
    const timeoutId = setTimeout(() => {
      setLoading(false);
      toast.error('Cover letter generation is taking too long.');
    }, 35000);

    try {
      const response = await axios.post('/api/resume/cover', {
        parsed: analysis,
        jd_text: jobDescription
      }, { timeout: 33000 });
      
      clearTimeout(timeoutId);
      toast.success('Cover letter generated!');
      return response.data.cover;
    } catch (error) {
      clearTimeout(timeoutId);
      console.error('Cover letter error:', error);
      
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        toast.error('Generation took too long. Try a shorter job description.');
        return 'Cover letter generation timed out. Please try again with a shorter job description.';
      } else {
        toast.error('Failed to generate cover letter. Please try again.');
        return 'Unable to generate cover letter at this time. Please try again or check if all services are running.';
      }
    } finally {
      setLoading(false);
    }
  };

  const loadResumeById = async (resumeId) => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/resume/${resumeId}`);
      toast.success('Previous analysis loaded');
      return response.data;
    } catch (error) {
      console.error('Error loading resume:', error);
      toast.error('Failed to load previous analysis');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    analyzeResume,
    rewriteBullets,
    matchJob,
    generateCoverLetter,
    loadResumeById
  };
};


