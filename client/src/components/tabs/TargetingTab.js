import React from 'react';
import { Upload, Target } from 'lucide-react';
import JobMatchInput from '../targeting/JobMatchInput';
import JobMatchResults from '../targeting/JobMatchResults';
import CoverLetterResults from '../targeting/CoverLetterResults';

const TargetingTab = ({ 
  analysis, 
  jobDescription,
  setJobDescription,
  jobMatchResult,
  coverLetter,
  onMatchJob,
  onGenerateCoverLetter,
  loading,
  onGoToReview 
}) => {
  if (!analysis) {
    return (
      <div className="h-full overflow-y-auto bg-gray-50 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-xl shadow-md p-8">
            <div className="text-center">
              <Upload className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Upload Your Resume First</h3>
              <p className="text-gray-600 mb-6">
                To use job targeting features, please upload your resume in the "Instant Resume Review" tab
              </p>
              <button
                onClick={onGoToReview}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
              >
                Go to Resume Review
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Resume Targeting & Job Matching</h2>
          <p className="text-gray-600 text-lg">
            Optimize your resume for specific job opportunities and increase your match score
          </p>
        </div>

        <div className="space-y-6">
          <JobMatchInput
            jobDescription={jobDescription}
            setJobDescription={setJobDescription}
            onMatchJob={onMatchJob}
            onGenerateCoverLetter={onGenerateCoverLetter}
            loading={loading}
          />

          {jobMatchResult && <JobMatchResults result={jobMatchResult} />}

          {coverLetter && <CoverLetterResults coverLetter={coverLetter} />}
        </div>
      </div>
    </div>
  );
};

export default TargetingTab;

