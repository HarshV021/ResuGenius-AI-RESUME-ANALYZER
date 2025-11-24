import React from 'react';
import CircularScore from '../CircularScore';
import ScoreMetric from '../ScoreMetric';
import { 
  Sparkles, Type, FileCheck, Users, GraduationCap, BookOpen, Target, FileText 
} from 'lucide-react';

const ScoreSidebar = ({ overallScore, scores, expandedSection, onSectionClick }) => {
  return (
    <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
      <div className="p-6">
        {/* Overall Score */}
        <div className="mb-6 pb-6 border-b border-gray-200">
          <CircularScore score={overallScore} size={120} label="OVERALL" />
          <div className="mt-4 text-center">
            <div className="inline-flex items-center px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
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
              ALL SECTIONS
            </div>
          </div>

          <ScoreMetric 
            label="Impact" 
            score={scores.impact} 
            icon={Sparkles}
            onClick={() => onSectionClick('impact')}
            isExpanded={expandedSection === 'impact'}
          />
          <ScoreMetric 
            label="Brevity" 
            score={scores.brevity} 
            icon={Type}
            onClick={() => onSectionClick('brevity')}
            isExpanded={expandedSection === 'brevity'}
          />
          <ScoreMetric 
            label="Style" 
            score={scores.style} 
            icon={FileCheck}
            onClick={() => onSectionClick('style')}
            isExpanded={expandedSection === 'style'}
          />
          <ScoreMetric 
            label="Sections" 
            score={scores.sections} 
            icon={BookOpen}
            onClick={() => onSectionClick('sections')}
            isExpanded={expandedSection === 'sections'}
          />
          <ScoreMetric 
            label="Soft Skills" 
            score={scores.softSkills} 
            icon={Users}
            onClick={() => onSectionClick('softSkills')}
            isExpanded={expandedSection === 'softSkills'}
          />
          <ScoreMetric 
            label="Hard Skills" 
            score={scores.hardSkills} 
            icon={Target}
            onClick={() => onSectionClick('hardSkills')}
            isExpanded={expandedSection === 'hardSkills'}
          />
          <ScoreMetric 
            label="Education" 
            score={scores.education} 
            icon={GraduationCap}
            onClick={() => onSectionClick('education')}
            isExpanded={expandedSection === 'education'}
          />
        </div>
      </div>
    </div>
  );
};

export default ScoreSidebar;







