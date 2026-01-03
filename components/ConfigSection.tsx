
import React, { useEffect, useState } from 'react';
import { Theme } from '../types';

interface ConfigSectionProps {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ConfigSection: React.FC<ConfigSectionProps> = ({ theme, setTheme }) => {
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    checkApiKey();
  }, []);

  const checkApiKey = async () => {
    if ((window as any).aistudio && (window as any).aistudio.hasSelectedApiKey) {
      const selected = await (window as any).aistudio.hasSelectedApiKey();
      setHasApiKey(selected);
    }
  };

  const handleApiKeySelect = async () => {
    if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
      checkApiKey();
    } else {
      alert('API Key selection is not available in this environment.');
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className={`flex flex-col h-full w-full p-8 overflow-y-auto pb-32 transition-colors ${isDark ? 'bg-black text-white' : 'bg-gray-100 text-black'}`}>
      <div className="max-w-2xl mx-auto w-full space-y-12">
        <div>
            <h2 className={`text-2xl font-condensed font-bold tracking-widest mb-6 border-b pb-2 ${isDark ? 'border-neutral-800' : 'border-gray-300'}`}>SETTINGS</h2>
            
            {/* API Key */}
            <div className={`p-6 rounded-2xl border flex items-center justify-between mb-8 ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-gray-300 shadow-sm'}`}>
                <div>
                    <h3 className="font-bold mb-1">Google Gemini API</h3>
                    <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${hasApiKey ? 'bg-green-500' : 'bg-red-500'}`}></span>
                        <p className={`text-xs ${isDark ? 'opacity-60' : 'text-gray-500'}`}>{hasApiKey ? 'Active & Connected' : 'No Key Selected'}</p>
                    </div>
                </div>
                <button 
                    onClick={handleApiKeySelect}
                    className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${isDark ? 'bg-white text-black hover:bg-neutral-200' : 'bg-black text-white hover:bg-neutral-800'}`}
                >
                    {hasApiKey ? 'Change Key' : 'Connect'}
                </button>
            </div>

            {/* Theme */}
            <div>
                <h3 className={`text-sm font-bold uppercase tracking-widest mb-4 ${isDark ? 'opacity-50' : 'text-gray-500'}`}>Appearance</h3>
                <div className="grid grid-cols-2 gap-4">
                    <button 
                        onClick={() => setTheme('dark')}
                        className={`p-4 rounded-xl border flex flex-col items-center gap-3 transition-all relative overflow-hidden ${theme === 'dark' 
                          ? (isDark ? 'bg-neutral-800 border-lime-400 ring-1 ring-lime-400' : 'bg-gray-800 text-white border-black') 
                          : (isDark ? 'bg-neutral-900 border-neutral-800 opacity-50 hover:opacity-100' : 'bg-white border-gray-300 opacity-50 hover:opacity-100')}`}
                    >
                        <div className="w-full h-24 bg-neutral-900 rounded-lg border border-neutral-800 relative overflow-hidden shadow-inner">
                            <div className="absolute top-3 left-3 w-16 h-4 bg-neutral-800 rounded"></div>
                            <div className="absolute top-10 left-3 right-3 bottom-3 bg-neutral-800 rounded opacity-50"></div>
                        </div>
                        <span className="text-xs font-bold uppercase tracking-wider">Dark Mode</span>
                    </button>

                    <button 
                         onClick={() => setTheme('light')}
                         className={`p-4 rounded-xl border flex flex-col items-center gap-3 transition-all relative overflow-hidden ${theme === 'light' 
                          ? (isDark ? 'bg-white text-black border-white' : 'bg-white border-lime-500 ring-1 ring-lime-500') 
                          : (isDark ? 'bg-neutral-900 border-neutral-800 opacity-50 hover:opacity-100' : 'bg-gray-100 border-gray-300 opacity-50 hover:opacity-100')}`}
                    >
                         <div className="w-full h-24 bg-white rounded-lg border border-gray-200 relative overflow-hidden shadow-inner">
                            <div className="absolute top-3 left-3 w-16 h-4 bg-gray-200 rounded"></div>
                            <div className="absolute top-10 left-3 right-3 bottom-3 bg-gray-50 rounded"></div>
                        </div>
                         <span className="text-xs font-bold uppercase tracking-wider">Light Mode</span>
                    </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ConfigSection;
