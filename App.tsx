
import React, { useState } from 'react';
import { AppSection, Theme, CarouselView } from './types';
import ConfigSection from './components/ConfigSection';
import CarouselsSection from './components/CarouselsSection';

// NavItem Helper - Smooth Grid Transition to prevent Icon Jitter
const NavItem = ({ isActive, onClick, icon, label, isDark }: { isActive: boolean, onClick: () => void, icon: React.ReactNode, label: string, isDark: boolean }) => (
    <button
        onClick={onClick}
        className={`
            relative h-14 rounded-2xl flex items-center justify-center overflow-hidden cursor-pointer
            transition-[flex-grow,background-color,color,box-shadow] duration-500 ease-[cubic-bezier(0.25,1,0.5,1)]
            ${isActive 
                ? 'flex-[2.5] bg-[#1A2E05] text-[#D0FE18] shadow-[0_0_20px_rgba(208,254,24,0.15)] border border-[#D0FE18]/20' 
                : `flex-1 bg-transparent ${isDark ? 'text-neutral-500 hover:text-neutral-300 hover:bg-white/5' : 'text-gray-400 hover:text-gray-600 hover:bg-black/5'}`
            }
        `}
    >
        {/* Icon - Fixed Stroke Width to prevent popping */}
        <div className={`flex-shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] ${isActive ? 'scale-110' : 'scale-100'}`}>
            {React.cloneElement(icon as React.ReactElement, { 
                width: 24, 
                height: 24, 
                strokeWidth: 2 // Constant stroke width for smoothness
            })}
        </div>
        
        {/* Label Wrapper - Uses Grid for smooth width animation */}
        <div 
            className={`
                grid transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.25,1,0.5,1)]
                ${isActive ? 'grid-cols-[1fr]' : 'grid-cols-[0fr]'}
            `}
        >
            <div className="overflow-hidden">
                <div 
                    className={`
                        whitespace-nowrap font-black uppercase tracking-widest text-[11px] md:text-xs pl-3
                        transition-opacity duration-300 ease-out
                        ${isActive ? 'opacity-100 delay-100' : 'opacity-0'}
                    `}
                >
                    {label}
                </div>
            </div>
        </div>
    </button>
);

const App: React.FC = () => {
  const [currentSection, setCurrentSection] = useState<AppSection>(AppSection.CAROUSELS);
  const [theme, setTheme] = useState<Theme>('dark');
  
  // Carousel State hoisted to support navigation reset
  const [carouselView, setCarouselView] = useState<CarouselView>('GALLERY');
  
  // Keyboard/Edit State to manage viewport visibility
  const [isTextEditing, setIsTextEditing] = useState(false);

  const isDark = theme === 'dark';

  return (
    <div className={`flex flex-col h-screen w-screen font-sans overflow-hidden transition-colors ${isDark ? 'bg-black text-white' : 'bg-white text-black'}`}>
      <main className="flex-grow relative overflow-hidden">
        
        <div className={`h-full w-full ${currentSection === AppSection.CAROUSELS ? 'block' : 'hidden'}`}>
          <CarouselsSection 
            theme={theme} 
            view={carouselView}
            onViewChange={setCarouselView}
            onTextEditing={setIsTextEditing}
          />
        </div>

        <div className={`h-full w-full ${currentSection === AppSection.CONFIG ? 'block' : 'hidden'}`}>
          <ConfigSection 
            theme={theme} 
            setTheme={setTheme} 
          />
        </div>
      </main>

      {/* 
        FULL WIDTH BOTTOM BAR NAVIGATION
        - Grounded (not floating)
        - Normal sizing
        - Smooth flex transitions
        - Hides when text is being edited to maximize keyboard space
      */}
      <nav className={`fixed bottom-0 left-0 w-full z-[100] pb-6 pt-2 px-4 md:px-8 border-t transition-transform duration-300 ${isTextEditing ? 'translate-y-full' : 'translate-y-0'} ${isDark ? 'bg-black/95 border-white/10' : 'bg-white/95 border-gray-200'}`}>
        <div className="flex justify-between items-center gap-2 md:gap-4 max-w-4xl mx-auto w-full">
            <NavItem 
                isActive={currentSection === AppSection.CAROUSELS}
                onClick={() => {
                    if (currentSection === AppSection.CAROUSELS) {
                        setCarouselView('GALLERY');
                    } else {
                        setCurrentSection(AppSection.CAROUSELS);
                    }
                }}
                icon={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>}
                label="Carousels"
                isDark={isDark}
            />

            <NavItem 
                isActive={currentSection === AppSection.CONFIG}
                onClick={() => setCurrentSection(AppSection.CONFIG)}
                icon={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.47a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.35a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>}
                label="Settings"
                isDark={isDark}
            />
        </div>
      </nav>
    </div>
  );
};

export default App;
