
import React, { useState } from 'react';
import { BrandBook, Theme, BrandBookIcon } from '../types';

interface BrandBooksSectionProps {
  brandBooks: BrandBook[];
  activeBookId: string | null;
  onSelectBook: (id: string) => void;
  onUpdateBook: (id: string, updates: Partial<BrandBook>) => void;
  onAddBook: () => void;
  onDeleteBook: (id: string) => void;
  theme: Theme;
}

const ICONS: BrandBookIcon[] = ['book', 'star', 'zap', 'diamond', 'cube', 'eye', 'heart', 'fire'];

const BrandBooksSection: React.FC<BrandBooksSectionProps> = ({ 
  brandBooks, 
  activeBookId, 
  onSelectBook, 
  onUpdateBook,
  onAddBook,
  onDeleteBook,
  theme
}) => {
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [bookToDelete, setBookToDelete] = useState<BrandBook | null>(null);

  // --- Generation State (for Editor) ---
  const [generatedLayouts, setGeneratedLayouts] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Configuration Constants for 9:16 (Story/Vertical Format)
  const CANVAS_WIDTH = 1080;
  const CANVAS_HEIGHT = 1920;
  const MARGIN = 50;
  const FONT_SIZE = 24;
  const LINE_HEIGHT_MULTIPLIER = 1.1;
  const FONT_FAMILY = "'Roboto Condensed', sans-serif";
  const LINE_HEIGHT = FONT_SIZE * LINE_HEIGHT_MULTIPLIER;
  const MAX_WIDTH = CANVAS_WIDTH - (MARGIN * 2);
  const MAX_HEIGHT = CANVAS_HEIGHT - (MARGIN * 2);

  // --- Generation Logic ---
  const processTextToImages = (text: string) => {
    if (!text.trim()) return;
    setIsProcessing(true);
    setGeneratedLayouts([]);

    setTimeout(() => {
      const canvas = document.createElement('canvas');
      canvas.width = CANVAS_WIDTH;
      canvas.height = CANVAS_HEIGHT;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        setIsProcessing(false);
        return;
      }

      const paragraphs = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
      ctx.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
      ctx.textBaseline = 'top';

      const pages: string[][] = [];
      let currentLines: string[] = [];
      let currentY = 0;

      paragraphs.forEach((paragraph) => {
        const words = paragraph.split(' ');
        let line = '';

        for (let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);

          if (metrics.width > MAX_WIDTH && n > 0) {
            currentLines.push(line);
            currentY += LINE_HEIGHT;
            line = words[n] + ' ';
            if (currentY + LINE_HEIGHT > MAX_HEIGHT) {
              pages.push(currentLines);
              currentLines = [];
              currentY = 0;
            }
          } else {
            line = testLine;
          }
        }
        currentLines.push(line);
        currentY += LINE_HEIGHT;
        if (currentY + LINE_HEIGHT > MAX_HEIGHT) {
           pages.push(currentLines);
           currentLines = [];
           currentY = 0;
        }
      });
      if (currentLines.length > 0) pages.push(currentLines);

      const results = pages.map(pageLines => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = '#000000';
        ctx.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
        let y = MARGIN;
        pageLines.forEach(textLine => {
          ctx.fillText(textLine.trim(), MARGIN, y);
          y += LINE_HEIGHT;
        });
        return canvas.toDataURL('image/png');
      });

      setGeneratedLayouts(results);
      setIsProcessing(false);

      // Save to parent state immediately to persist
      if (editingBookId) {
        onUpdateBook(editingBookId, { generatedBriefs: results });
      }

    }, 100);
  };

  const handleEditClick = (e: React.MouseEvent, bookId: string) => {
      e.stopPropagation();
      const book = brandBooks.find(b => b.id === bookId);
      if (book) {
          setEditingBookId(bookId);
          // Load pre-generated briefs if available
          setGeneratedLayouts(book.generatedBriefs || []);
      }
  };

  const handleDeleteClick = (e: React.MouseEvent, book: BrandBook) => {
      e.stopPropagation();
      setBookToDelete(book);
  };

  const confirmDelete = () => {
      if (bookToDelete) {
          onDeleteBook(bookToDelete.id);
          setBookToDelete(null);
      }
  };

  const renderIcon = (icon: BrandBookIcon) => {
      switch (icon) {
          case 'book': return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>;
          case 'star': return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>;
          case 'zap': return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>;
          case 'diamond': return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12l4 6-10 13L2 9z"></path></svg>;
          case 'cube': return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>;
          case 'eye': return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>;
          case 'heart': return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>;
          case 'fire': return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-2.221-5.385-1-8 4.085 2.412 6 5.5 6 5.5s1.256-2.583 3.5-5c1.026 5.433-6.526 10.963-6.526 14.963a3.5 3.5 0 0 1-7 0c0-2.32 1.95-4.46 3.5-5.5.545 1.01 1.025 2.037 1.025 3.537z"></path></svg>;
          default: return null;
      }
  }

  const isDark = theme === 'dark';

  // --- EDITOR SUB-VIEW ---
  if (editingBookId) {
      const book = brandBooks.find(b => b.id === editingBookId);
      if (!book) return null;

      return (
        <div className={`flex flex-col h-full w-full p-4 md:p-8 overflow-y-auto pb-32 transition-colors ${isDark ? 'bg-black text-white' : 'bg-white text-black'}`}>
            <div className="max-w-3xl mx-auto w-full space-y-6">
                {/* Header */}
                <div className={`flex items-center gap-4 border-b pb-4 ${isDark ? 'border-neutral-800' : 'border-gray-200'}`}>
                    <button 
                        onClick={() => setEditingBookId(null)}
                        className={`p-2 -ml-2 rounded-full transition-all ${isDark ? 'text-neutral-400 hover:text-white hover:bg-neutral-800' : 'text-gray-400 hover:text-black hover:bg-gray-100'}`}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                    </button>
                    <div className="flex-grow">
                        <input 
                            type="text" 
                            value={book.name}
                            onChange={(e) => onUpdateBook(book.id, { name: e.target.value })}
                            className={`bg-transparent text-xl font-bold font-condensed tracking-wide focus:outline-none w-full ${isDark ? 'text-white placeholder-neutral-700' : 'text-black placeholder-gray-300'}`}
                            placeholder="Book Name"
                        />
                    </div>
                    <div className="text-[10px] uppercase tracking-widest font-bold opacity-50">
                        Editing Settings
                    </div>
                </div>
                
                {/* Icon Selection */}
                <div className={`rounded-2xl p-4 border flex flex-wrap gap-4 items-center ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-gray-50 border-gray-200'}`}>
                    <span className="text-xs uppercase font-bold tracking-widest opacity-50 mr-2">Book Icon:</span>
                    {ICONS.map((icon) => (
                        <button
                            key={icon}
                            onClick={() => onUpdateBook(book.id, { icon })}
                            className={`p-3 rounded-xl transition-all ${book.icon === icon 
                                ? 'bg-lime-400 text-black shadow-lg scale-110' 
                                : (isDark ? 'bg-neutral-800 text-neutral-400 hover:text-white' : 'bg-white text-gray-400 hover:text-black')}`}
                        >
                            {renderIcon(icon)}
                        </button>
                    ))}
                </div>

                {/* Settings & Text Content */}
                <div className={`rounded-2xl p-4 shadow-xl flex flex-col gap-4 border ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-gray-50 border-gray-200'}`}>
                  <textarea
                    value={book.content}
                    onChange={(e) => onUpdateBook(book.id, { content: e.target.value })}
                    placeholder="Paste your brand guidelines, story text, or creative brief here..."
                    className={`w-full h-96 bg-transparent resize-none font-sans text-sm p-2 leading-relaxed focus:outline-none ${isDark ? 'text-white placeholder-neutral-600' : 'text-black placeholder-gray-400'}`}
                  />
                  <button 
                    onClick={() => processTextToImages(book.content)}
                    disabled={!book.content.trim() || isProcessing}
                    className={`w-full font-bold py-3 px-4 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider shadow-lg active:scale-95 transform ${isDark ? 'bg-white text-black hover:bg-gray-200' : 'bg-black text-white hover:bg-gray-800'}`}
                  >
                    {isProcessing ? 'Processing 9:16 Layouts...' : 'GO'}
                  </button>
                </div>

                {/* Generated Previews */}
                {generatedLayouts.length > 0 && (
                  <div className="space-y-4 animate-fade-in pt-8">
                    <div className={`flex justify-between items-center text-xs uppercase tracking-wider border-b pb-2 ${isDark ? 'text-neutral-400 border-neutral-800' : 'text-gray-400 border-gray-200'}`}>
                       <span>Generated Pages (Cached)</span>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {generatedLayouts.map((src, index) => (
                        <div key={index} className={`group relative rounded-lg overflow-hidden border aspect-[9/16] ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-gray-100 border-gray-200'}`}>
                          <div className="absolute top-2 left-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded backdrop-blur-sm z-10 border border-white/10">
                             PAGE {index + 1}
                          </div>
                          <img src={src} alt={`Page ${index + 1}`} className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
        </div>
      );
  }

  // --- LIST VIEW ---
  return (
    <div className={`relative flex flex-col h-full w-full p-4 md:p-8 overflow-y-auto pb-32 transition-colors ${isDark ? 'bg-black text-white' : 'bg-white text-black'}`}>
        <div className="max-w-4xl mx-auto w-full space-y-8">
            <div className={`flex items-center justify-between border-b pb-6 ${isDark ? 'border-neutral-800' : 'border-gray-200'}`}>
                <div>
                    <h2 className="text-2xl font-condensed font-bold tracking-widest mb-1">BRAND BOOKS</h2>
                    <p className={`text-xs ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>Organize your creative identities.</p>
                </div>

                {/* NEW ADD BUTTON */}
                <button 
                    onClick={onAddBook}
                    className="flex items-center gap-2 bg-[#D0FE18] text-black font-bold px-4 py-3 rounded-xl text-xs uppercase tracking-widest hover:bg-[#bcf000] transition-colors shadow-lg active:scale-95 transform"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    New Book
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {brandBooks.map(book => {
                    const isActive = book.id === activeBookId;
                    return (
                        <div 
                            key={book.id}
                            onClick={() => onSelectBook(book.id)}
                            className={`group relative h-28 border rounded-2xl overflow-hidden cursor-pointer transition-all shadow-xl hover:-translate-y-1 animate-fade-in
                                ${isDark 
                                    ? `bg-neutral-900 ${isActive ? 'border-lime-400 ring-1 ring-lime-400/50' : 'border-neutral-800 hover:border-white/30'}` 
                                    : `bg-gray-50 ${isActive ? 'border-black ring-1 ring-black/10' : 'border-gray-200 hover:border-black/30'}`
                                }`}
                        >
                             {/* Preview Background */}
                            <div className={`absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] ${isDark ? 'from-neutral-700 via-neutral-900 to-black' : 'from-gray-300 via-gray-100 to-white'}`}></div>
                            
                            {/* Icon Watermark */}
                            <div className={`absolute right-4 bottom-4 opacity-10 transform scale-[2] pointer-events-none ${isDark ? 'text-white' : 'text-black'}`}>
                                {renderIcon(book.icon || 'book')}
                            </div>

                            <div className="absolute inset-0 p-5 flex flex-col justify-center z-10">
                                <div>
                                    <div className="flex justify-between items-center pr-12">
                                        <h3 className={`text-lg font-bold truncate ${isActive ? (isDark ? 'text-lime-400' : 'text-black') : (isDark ? 'text-white' : 'text-gray-800')}`}>{book.name}</h3>
                                    </div>
                                    <p className={`text-[10px] uppercase tracking-wider mt-1 ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>
                                        {new Date(book.lastModified).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            {/* Delete Button (Left of Gear) */}
                            <button
                                onClick={(e) => handleDeleteClick(e, book)}
                                className={`absolute top-3 right-12 p-2 rounded-full backdrop-blur-md transition-all z-20 shadow-sm opacity-0 group-hover:opacity-100 ${isDark ? 'bg-black/50 hover:bg-red-500 text-neutral-400 hover:text-white' : 'bg-white/50 hover:bg-red-500 text-gray-500 hover:text-white'}`}
                                title="Delete Brand Book"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                            </button>

                            {/* Gear Icon (Edit Settings) - Always Visible */}
                            <button
                                onClick={(e) => handleEditClick(e, book.id)}
                                className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all z-20 shadow-sm ${isDark ? 'bg-black/50 hover:bg-white text-neutral-400 hover:text-black' : 'bg-white/50 hover:bg-black text-gray-500 hover:text-white'}`}
                                title="Edit Settings"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>

        {/* Delete Confirmation Modal */}
        {bookToDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                <div className={`w-full max-w-sm rounded-2xl border shadow-2xl p-6 ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-gray-200'}`}>
                    <h3 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-black'}`}>Delete Brand Book?</h3>
                    <p className={`text-sm mb-6 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>
                        Are you sure you want to delete <span className="font-bold">"{bookToDelete.name}"</span>? This action cannot be undone.
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setBookToDelete(null)}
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

export default BrandBooksSection;
