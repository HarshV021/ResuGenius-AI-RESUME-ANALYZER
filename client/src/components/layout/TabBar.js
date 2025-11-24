import React from 'react';

const TabBar = ({ activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'review', label: 'INSTANT RESUME REVIEW' },
    { id: 'samples', label: 'RESUME SAMPLES' },
    { id: 'targeting', label: 'RESUME TARGETING' },
    { id: 'linkedin', label: 'LINKEDIN OPTIMIZATION' }
  ];

  return (
    <div className="bg-white border-b border-gray-200">
      <div className="flex space-x-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-4 font-semibold text-sm transition-all ${
              activeTab === tab.id
                ? 'bg-white text-blue-600 border-b-2 border-blue-600'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default TabBar;







