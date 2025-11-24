import React, { useState } from 'react';
import { FileText, Copy, Check } from 'lucide-react';

const CoverLetterResults = ({ coverLetter }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(coverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="bg-green-100 p-2 rounded-lg mr-3">
            <FileText className="h-6 w-6 text-green-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Generated Cover Letter</h3>
            <p className="text-sm text-gray-500">Tailored to the job description</p>
          </div>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 mr-2" />
              Copy
            </>
          )}
        </button>
      </div>
      
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <pre className="whitespace-pre-wrap font-sans text-gray-800 leading-relaxed">
          {coverLetter}
        </pre>
      </div>
    </div>
  );
};

export default CoverLetterResults;

