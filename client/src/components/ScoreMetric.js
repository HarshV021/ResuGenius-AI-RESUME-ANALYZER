import React from 'react';
import { ChevronDown } from 'lucide-react';

const ScoreMetric = ({ label, score, icon: Icon, onClick, isExpanded }) => {
  const getColor = () => {
    if (score >= 90) return 'bg-green-100 text-green-700 border-green-300';
    if (score >= 75) return 'bg-blue-100 text-blue-700 border-blue-300';
    if (score >= 60) return 'bg-orange-100 text-orange-700 border-orange-300';
    return 'bg-red-100 text-red-700 border-red-300';
  };

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors border-l-4 border-transparent hover:border-blue-500"
    >
      <div className="flex items-center space-x-3">
        {Icon && <Icon className="h-5 w-5 text-gray-600" />}
        <span className="font-medium text-gray-900">{label}</span>
      </div>
      <div className="flex items-center space-x-2">
        <span className={`px-3 py-1 rounded-full text-sm font-bold ${getColor()}`}>
          {Math.round(score)}
        </span>
        <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
      </div>
    </button>
  );
};

export default ScoreMetric;









