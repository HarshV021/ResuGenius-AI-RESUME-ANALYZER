import React from 'react';
import { FileText, User, Mail, Phone, MapPin } from 'lucide-react';

const ResumePreview = ({ analysis, fileName }) => {
  if (!analysis) {
    return (
      <div className="p-6">
        <div className="bg-white rounded-lg shadow-sm p-6 text-center">
          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No resume uploaded</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-700 to-slate-800 text-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span className="font-semibold text-sm">RESUME PREVIEW</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 max-h-96 overflow-y-auto">
          {/* File Info */}
          <div className="pb-4 border-b border-gray-200">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Document</p>
            <p className="font-medium text-gray-900 truncate">{fileName}</p>
          </div>

          {/* Contact Info */}
          <div className="space-y-2">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Contact Information</p>
            
            {analysis.name && (
              <div className="flex items-center space-x-2 text-sm">
                <User className="h-4 w-4 text-gray-400" />
                <span className="text-gray-700">{analysis.name}</span>
              </div>
            )}
            
            {analysis.email && (
              <div className="flex items-center space-x-2 text-sm">
                <Mail className="h-4 w-4 text-gray-400" />
                <span className="text-gray-700">{analysis.email}</span>
              </div>
            )}
            
            {analysis.phone && (
              <div className="flex items-center space-x-2 text-sm">
                <Phone className="h-4 w-4 text-gray-400" />
                <span className="text-gray-700">{analysis.phone}</span>
              </div>
            )}
            
            {analysis.location && (
              <div className="flex items-center space-x-2 text-sm">
                <MapPin className="h-4 w-4 text-gray-400" />
                <span className="text-gray-700">{analysis.location}</span>
              </div>
            )}
          </div>

          {/* Skills Preview */}
          {analysis.skills && analysis.skills.length > 0 && (
            <div className="pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-2">
                Skills ({analysis.skills.length})
              </p>
              <div className="flex flex-wrap gap-1">
                {analysis.skills.slice(0, 10).map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs"
                  >
                    {skill}
                  </span>
                ))}
                {analysis.skills.length > 10 && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                    +{analysis.skills.length - 10} more
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Bullets Preview */}
          {analysis.bullets && analysis.bullets.length > 0 && (
            <div className="pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-2">
                Experience Highlights
              </p>
              <ul className="space-y-1 text-xs text-gray-600">
                {analysis.bullets.slice(0, 3).map((bullet, idx) => (
                  <li key={idx} className="flex items-start">
                    <span className="mr-2">•</span>
                    <span className="line-clamp-2">{bullet}</span>
                  </li>
                ))}
                {analysis.bullets.length > 3 && (
                  <li className="text-gray-400 italic ml-3">
                    +{analysis.bullets.length - 3} more bullet points
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResumePreview;









