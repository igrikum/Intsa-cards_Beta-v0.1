
import React, { useState } from 'react';
import { CreateConfig, ModelType, AspectRatio, Resolution, FormatPreset, Theme } from '../types';

interface FormatSectionProps {
  onSelectPreset: (preset: FormatPreset) => void;
  activeFormatId: string | null;
  theme: Theme;
}

const FormatSection: React.FC<FormatSectionProps> = ({ onSelectPreset, activeFormatId, theme }) => {
  const [editingPreset, setEditingPreset] = useState<FormatPreset | null>(null);
  const [formatToDelete, setFormatToDelete] = useState<FormatPreset | null>(null);

  // Initialize with a default Instagram Story format
  const [formats, setFormats] = useState<FormatPreset[]>([
    {
        id: 'story-default',
        name: 'Standard Story',
        description: 'Clean 9:16 layout for daily updates',
        config: {
            defaultAspectRatio: AspectRatio.PORTRAIT,
            defaultResolution: Resolution.R2K,
            defaultModel: ModelType.NANO_BANANA_PRO,
            systemPrompt: `Based off the creative brief and all user-provided inputs, including scanned brief pages, user-written text, and uploaded images, follow these rules:

You will receive three types of input:
1) Scanned images containing the creative brief (mostly black text on white or plain background).
2) Images that must be used in the final generation.
3) A user-written prompt in plain text.

Image handling:
- If an image is mostly text on a white or plain background, treat it as a BRIEF_SCAN.
- All other images are ASSETS.

Usage rules:
- BRIEF_SCANS are used only to read and extract instructions, constraints, and exact wording. Never include them visually and never use them as style references.
- ASSETS must all be used visually in the final generation.

Input priority:
1) Rules, constraints, and exact text from BRIEF_SCANS.
2) Task intent and context from the user-written prompt.
3) Visual content from ASSETS.

If there is a conflict:
- BRIEF_SCANS override the user-written prompt.
- The user-written prompt overrides assumptions or defaults.

Do not invent missing facts, text, or requirements.
Do not add stylistic or layout decisions unless they are implied by the brief or the assets.

Create an image that represents:`
        }
    }
  ]);

  const handleEditClick = (e: React.MouseEvent, preset: FormatPreset) => {
    e.stopPropagation();
    setEditingPreset({ ...preset });
  };

  const handleDeleteClick = (e: React.MouseEvent, preset: FormatPreset) => {
    e.stopPropagation();
    setFormatToDelete(preset);
  };

  const confirmDelete = () => {
    if (formatToDelete) {
        setFormats(prev => prev.filter(f => f.id !== formatToDelete.id));
        setFormatToDelete(null);
    }
  };

  const handleAddFormat = () => {
      const newFormat: FormatPreset = {
          id: `format-${Date.now()}`,
          name: 'New Story Format',
          description: 'Custom 9:16 Configuration',
          config: {
              defaultAspectRatio: AspectRatio.PORTRAIT,
              defaultResolution: Resolution.R2K,
              defaultModel: ModelType.NANO_BANANA_PRO,
              systemPrompt: ''
          }
      };
      setFormats(prev => [...prev, newFormat]);
      setEditingPreset(newFormat);
  };

  const handleApplySettings = () => {
    if (editingPreset) {
      // Update the format in the list
      setFormats(prev => prev.map(f => f.id === editingPreset.id ? editingPreset : f));
      
      // Select it for creation if it's currently active (or we could just save)
      // Note: We don't auto-select on save here to avoid confusion, just update the data.
      // But if the user wants to "Save & Generate", we might want to ensure it is selected.
      if (activeFormatId === editingPreset.id) {
          // If it was already active, we might want to re-trigger to update config, but for now just updating list is enough as subsequent clicks will work.
          // Or we can force update:
          onSelectPreset(editingPreset);
      } else {
         onSelectPreset(editingPreset);
      }

      setEditingPreset(null);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className={`flex h-full w-full p-4 md:p-8 overflow-y-auto pb-32 transition-colors ${isDark ? 'bg-black text-white' : 'bg-white text-black'}`}>
      <div className="max-w-4xl mx-auto w-full space-y-8">
        
        {/* Instagram Stories Section */}
        <div>
            <h2 className="text-2xl font-condensed font-bold tracking-widest mb-1 border-b pb-4 mb-6 border-gray-200 dark:border-neutral-800">
                INSTAGRAM STORIES
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {formats.map((preset) => {
                const isActive = activeFormatId === preset.id;
                return (
                <div 
                key={preset.id}
                onClick={() => onSelectPreset(preset)}
                className={`group relative h-40 border rounded-2xl overflow-hidden cursor-pointer transition-all shadow-xl hover:-translate-y-1 
                    ${isDark 
                        ? `bg-neutral-900 ${isActive ? 'border-lime-400 ring-1 ring-lime-400/50' : 'border-neutral-800 hover:border-white/30'}` 
                        : `bg-gray-50 ${isActive ? 'border-black ring-1 ring-black/10' : 'border-gray-200 hover:border-black/30'}`
                    }`}
                >
                    {/* Preview Background Gradient */}
                    <div className={`absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] ${isDark ? 'from-neutral-700 via-neutral-900 to-black' : 'from-gray-300 via-gray-100 to-white'}`}></div>
                    
                    {/* Active Indicator (Corner) */}
                    {isActive && (
                        <div className="absolute top-0 right-0 p-2">
                             <div className="w-2 h-2 rounded-full bg-lime-400 shadow-[0_0_10px_#84cc16]"></div>
                        </div>
                    )}

                    <div className="absolute inset-0 p-5 flex flex-col justify-between z-10">
                        <div>
                            <h3 className={`text-lg font-bold truncate pr-16 ${isActive ? (isDark ? 'text-lime-400' : 'text-black') : (isDark ? 'text-white' : 'text-gray-800')}`}>{preset.name}</h3>
                            <p className={`text-[10px] uppercase tracking-wider mt-1 ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>
                                9:16 • {preset.config.defaultModel === ModelType.NANO_BANANA_PRO ? 'PRO' : 'FAST'}
                            </p>
                        </div>
                        <p className={`text-[10px] line-clamp-2 leading-relaxed opacity-60 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>
                            {preset.description}
                        </p>
                    </div>
                    
                    {/* Delete Button */}
                    <button 
                        onClick={(e) => handleDeleteClick(e, preset)}
                        className={`absolute top-3 right-12 p-2 rounded-full backdrop-blur-md transition-all z-20 shadow-sm ${isDark ? 'bg-black/50 hover:bg-red-500 text-neutral-400 hover:text-white' : 'bg-white/50 hover:bg-red-500 text-gray-500 hover:text-white'}`}
                        title="Delete Format"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>

                    {/* Settings Button */}
                    <button 
                    onClick={(e) => handleEditClick(e, preset)}
                    className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all z-20 shadow-sm ${isDark ? 'bg-black/50 hover:bg-white text-neutral-400 hover:text-black' : 'bg-white/50 hover:bg-black text-gray-500 hover:text-white'}`}
                    title="Settings"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                    </button>
                </div>
            )})}

            {/* Add Another Format Card */}
            <div 
                onClick={handleAddFormat}
                className={`h-40 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all hover:opacity-100 opacity-50 ${isDark ? 'border-neutral-800 hover:border-neutral-600 bg-neutral-900/30' : 'border-gray-300 hover:border-gray-400 bg-gray-50/50'}`}
            >
                <div className={`p-3 rounded-full mb-3 ${isDark ? 'bg-neutral-800 text-white' : 'bg-white text-black shadow-sm'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                </div>
                <span className="text-xs font-bold uppercase tracking-widest">Add another format</span>
            </div>
            </div>
        </div>

      </div>

      {/* Preset Customization Modal */}
      {editingPreset && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-xl rounded-3xl border shadow-[0_32px_64px_-16px_rgba(0,0,0,0.8)] overflow-hidden ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-gray-200'}`}>
            <div className={`p-6 border-b flex justify-between items-center ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
               <input 
                 type="text"
                 value={editingPreset.name}
                 onChange={(e) => setEditingPreset({...editingPreset, name: e.target.value})}
                 className={`text-xl font-black uppercase tracking-widest bg-transparent focus:outline-none w-full mr-4 ${isDark ? 'text-white' : 'text-black'}`}
                 placeholder="FORMAT NAME"
               />
               <button onClick={() => setEditingPreset(null)} className={`transition-colors ${isDark ? 'text-neutral-500 hover:text-white' : 'text-gray-400 hover:text-black'}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
               </button>
            </div>
            
            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto scrollbar-hide">
               {/* Description */}
               <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Description</label>
                  <input 
                    type="text"
                    value={editingPreset.description}
                    onChange={(e) => setEditingPreset({...editingPreset, description: e.target.value})}
                    className={`w-full rounded-xl border p-3 text-sm focus:outline-none transition-all ${isDark ? 'bg-black/50 border-white/5 text-white focus:border-white/20' : 'bg-gray-50 border-gray-200 text-black focus:border-gray-400'}`}
                    placeholder="Short description..."
                  />
               </div>

               {/* System Prompt */}
               <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-neutral-500">System Instruction</label>
                  <textarea 
                    value={editingPreset.config.systemPrompt}
                    onChange={(e) => setEditingPreset({...editingPreset, config: {...editingPreset.config, systemPrompt: e.target.value}})}
                    className={`w-full h-32 rounded-xl border p-4 text-sm focus:outline-none transition-all resize-none ${isDark ? 'bg-black/50 border-white/5 text-white focus:border-white/20' : 'bg-gray-50 border-gray-200 text-black focus:border-gray-400'}`}
                    placeholder="Underlying instructions for the AI..."
                  />
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Model */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Default Model</label>
                    <select 
                      value={editingPreset.config.defaultModel}
                      onChange={(e) => setEditingPreset({...editingPreset, config: {...editingPreset.config, defaultModel: e.target.value as ModelType}})}
                      className={`w-full rounded-xl border p-3 text-sm focus:outline-none appearance-none cursor-pointer ${isDark ? 'bg-black/50 border-white/5 text-white' : 'bg-gray-50 border-gray-200 text-black'}`}
                    >
                      <option value={ModelType.NANO_BANANA}>Nano Banana</option>
                      <option value={ModelType.NANO_BANANA_PRO}>Nano Banana Pro</option>
                    </select>
                  </div>

                  {/* Aspect Ratio */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Default Aspect Ratio</label>
                    <select 
                      value={editingPreset.config.defaultAspectRatio}
                      onChange={(e) => setEditingPreset({...editingPreset, config: {...editingPreset.config, defaultAspectRatio: e.target.value as AspectRatio}})}
                      className={`w-full rounded-xl border p-3 text-sm focus:outline-none appearance-none cursor-pointer ${isDark ? 'bg-black/50 border-white/5 text-white' : 'bg-gray-50 border-gray-200 text-black'}`}
                    >
                      {Object.values(AspectRatio).map(ratio => <option key={ratio} value={ratio}>{ratio}</option>)}
                    </select>
                  </div>

                  {/* Resolution */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Default Resolution</label>
                    <select 
                      value={editingPreset.config.defaultResolution}
                      onChange={(e) => setEditingPreset({...editingPreset, config: {...editingPreset.config, defaultResolution: e.target.value as Resolution}})}
                      className={`w-full rounded-xl border p-3 text-sm focus:outline-none appearance-none cursor-pointer ${isDark ? 'bg-black/50 border-white/5 text-white' : 'bg-gray-50 border-gray-200 text-black'}`}
                    >
                      {Object.values(Resolution).map(res => <option key={res} value={res}>{res}</option>)}
                    </select>
                  </div>
               </div>
            </div>

            <div className={`p-6 border-t ${isDark ? 'bg-black/20 border-white/5' : 'bg-gray-50 border-gray-100'}`}>
               <button 
                onClick={handleApplySettings}
                className={`w-full font-black py-4 rounded-2xl text-xs uppercase tracking-[0.2em] transition-all active:scale-95 shadow-2xl ${isDark ? 'bg-white text-black hover:bg-neutral-200' : 'bg-black text-white hover:bg-gray-800'}`}
               >
                  Save & Generate
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {formatToDelete && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                <div className={`w-full max-w-sm rounded-2xl border shadow-2xl p-6 ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-gray-200'}`}>
                    <h3 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-black'}`}>Delete Format?</h3>
                    <p className={`text-sm mb-6 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>
                        Are you sure you want to delete <span className="font-bold">"{formatToDelete.name}"</span>?
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setFormatToDelete(null)}
                            className={`flex-1 py-3 rounded-xl text-xs uppercase font-bold tracking-widest transition-colors ${isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-gray-100 hover:bg-gray-200 text-black'}`}
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={confirmDelete}
                            className="flex-1 py-3 rounded-xl text-xs uppercase font-bold tracking-widest bg-red-600 hover:bg-red-700 text-white transition-colors"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            </div>
      )}
    </div>
  );
};

export default FormatSection;
