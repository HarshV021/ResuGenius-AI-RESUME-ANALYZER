import React from 'react';
import { CheckCircle, XCircle, Lightbulb, TrendingUp } from 'lucide-react';

const JobMatchResults = ({ result }) => {
  // Fix NaN issue - ensure we always have a valid number
  const matchScore = result.match_score 
    ? (typeof result.match_score === 'number' ? result.match_score : parseInt(result.match_score) || 0)
    : (result.score ? Math.round(result.score * 100) : 0);

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h3 className="text-2xl font-bold text-gray-900 mb-6">Match Analysis Results</h3>
      
      {/* Match Score */}
      <div className="bg-gradient-to-r from-green-50 to-blue-50 p-8 rounded-xl border-2 border-green-200 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-lg font-bold text-gray-900">Your Match Score</h4>
          <div className="text-5xl font-bold text-green-600">
            {matchScore}%
          </div>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4">
          <div
            className="bg-gradient-to-r from-green-500 via-blue-500 to-purple-500 h-4 rounded-full transition-all duration-1000"
            style={{ width: `${matchScore}%` }}
          ></div>
        </div>
        <p className="text-gray-700 mt-4">
          {matchScore >= 80 ? '🎉 Excellent match! Your resume aligns well with this position.' :
           matchScore >= 60 ? '👍 Good match! Consider adding a few missing skills.' :
           '💡 Fair match. Review the missing skills and update your resume accordingly.'}
        </p>
      </div>

      {/* Skills Grid */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Matching Skills */}
        <div className="bg-green-50 p-6 rounded-lg border border-green-200">
          <h4 className="font-semibold text-green-700 mb-3 flex items-center text-lg">
            <CheckCircle className="h-5 w-5 mr-2" />
            Matching Skills ({(result.matching_skills || []).length})
          </h4>
          {result.matching_skills && result.matching_skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {result.matching_skills.map((skill, idx) => (
                <span key={idx} className="px-3 py-2 bg-green-100 text-green-800 rounded-lg text-sm font-medium">
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-sm">
              No specific matching skills identified. The match is based on overall content similarity.
            </p>
          )}
        </div>

        {/* Missing Skills */}
        <div className="bg-red-50 p-6 rounded-lg border border-red-200">
          <h4 className="font-semibold text-red-700 mb-3 flex items-center text-lg">
            <XCircle className="h-5 w-5 mr-2" />
            Missing Skills ({(result.missing_skills || []).length})
          </h4>
          {result.missing_skills && result.missing_skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {result.missing_skills.map((skill, idx) => (
                <span key={idx} className="px-3 py-2 bg-red-100 text-red-800 rounded-lg text-sm font-medium">
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-sm">
              Great! No critical skill gaps identified based on the job description.
            </p>
          )}
        </div>
      </div>

      {/* Recommendations */}
      {result.recommendations && result.recommendations.length > 0 && (
        <div className="bg-blue-50 p-6 rounded-lg border border-blue-200 mb-6">
          <h4 className="font-semibold text-blue-900 mb-3 flex items-center text-lg">
            <Lightbulb className="h-5 w-5 mr-2" />
            Recommendations
          </h4>
          <ul className="space-y-2">
            {result.recommendations.map((rec, idx) => (
              <li key={idx} className="text-gray-700 flex items-start">
                <span className="text-blue-600 mr-2 font-bold">•</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Strengths */}
      {result.strengths && result.strengths.length > 0 && (
        <div className="bg-green-50 p-6 rounded-lg border border-green-200">
          <h4 className="font-semibold text-green-900 mb-3 flex items-center text-lg">
            <TrendingUp className="h-5 w-5 mr-2" />
            Your Strengths
          </h4>
          <ul className="space-y-2">
            {result.strengths.map((strength, idx) => (
              <li key={idx} className="text-gray-700 flex items-start">
                <span className="text-green-600 mr-2 font-bold">✓</span>
                <span>{strength}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default JobMatchResults;

