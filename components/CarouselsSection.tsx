
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { Theme, CarouselSlide, CarouselConfig, CarouselView, CarouselImageSettings } from '../types';
import html2canvas from 'html2canvas';
import saveAs from 'file-saver';

interface CarouselsSectionProps {
  theme: Theme;
  view: CarouselView;
  onViewChange: (view: CarouselView) => void;
  onTextEditing?: (isEditing: boolean) => void;
}

// --- ANIMATION CONSTANTS & STYLES ---
const EASING_PREMIUM = "cubic-bezier(0.16, 1, 0.3, 1)"; // "Apple-like" smooth easing
const DURATION_FAST = "300ms";
const DURATION_MEDIUM = "500ms";

const ANIMATION_STYLES = `
  @keyframes slideUpFade {
    from { opacity: 0; transform: translateY(20px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes scaleIn {
    from { opacity: 0; transform: scale(0.9); }
    to { opacity: 1; transform: scale(1); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  .anim-slide-up { animation: slideUpFade ${DURATION_MEDIUM} ${EASING_PREMIUM} forwards; }
  .anim-scale-in { animation: scaleIn ${DURATION_FAST} ${EASING_PREMIUM} forwards; }
  .anim-fade-in { animation: fadeIn ${DURATION_FAST} ease-out forwards; }
  
  .transition-premium { transition: all ${DURATION_MEDIUM} ${EASING_PREMIUM}; }
  .transition-fast { transition: all ${DURATION_FAST} ${EASING_PREMIUM}; }
`;

const FONTS = [
    { name: 'Montserrat Alternates', value: '"Montserrat Alternates", sans-serif' },
    { name: 'Montserrat', value: '"Montserrat", sans-serif' },
    { name: 'Inter', value: '"Inter", sans-serif' },
    { name: 'Poppins', value: '"Poppins", sans-serif' },
    { name: 'Playfair Display', value: '"Playfair Display", serif' },
    { name: 'Oswald', value: '"Oswald", sans-serif' },
    { name: 'Roboto Condensed', value: '"Roboto Condensed", sans-serif' },
    { name: 'Raleway', value: '"Raleway", sans-serif' },
    { name: 'Open Sans', value: '"Open Sans", sans-serif' },
    { name: 'Serif', value: 'serif' },
];

const WEIGHTS = [
    { name: 'Thin', value: '100' },
    { name: 'Light', value: '300' },
    { name: 'Regular', value: '400' },
    { name: 'Medium', value: '500' },
    { name: 'Semi Bold', value: '600' },
    { name: 'Bold', value: '700' },
    { name: 'Extra Bold', value: '800' },
    { name: 'Black', value: '900' },
];

const CASINGS = [
    { name: 'Normal', value: 'none', label: 'Normal Text' },
    { name: 'Uppercase', value: 'uppercase', label: 'UPPERCASE' },
    { name: 'Lowercase', value: 'lowercase', label: 'lowercase' },
];

const DEFAULT_PRESETS = [
    '#FBF5EC', '#FFFFFF', '#000000', '#2859BA', '#7DAEB1', 
    '#EFE3D4', '#C69C83', '#00FF00', '#39FF14', '#D0FE18', 
    '#FF8A2A', '#FFC44D', '#1A2E05', '#1247A8', '#FF0000',
    '#0000FF', '#FFFF00', '#00FFFF', '#FF00FF', '#C0C0C0'
];

const PATTERNS = [
    { type: 'none', label: 'None' },
    { type: 'grid', label: 'Grid' },
    { type: 'dots', label: 'Dots' },
    { type: 'cross', label: 'Cross' },
    { type: 'diagonal', label: 'Stripes' },
    { type: 'waves', label: 'Waves' },
    { type: 'checker', label: 'Checker' },
    { type: 'stars', label: 'Stars' },
    { type: 'hearts', label: 'Hearts' },
];

const DEFAULT_CONFIG: CarouselConfig = { 
    backgroundColor: '#FBF5EC', 
    textAreaColor: '#2859BA', 
    textColor: '#FFFFFF', 
    handle: '@username',
    width: 1080,
    height: 1350, 
    titleFont: '"Montserrat Alternates", sans-serif', 
    bodyFont: '"Montserrat", sans-serif', 
    titleSize: 75, 
    bodySize: 40, 
    titleWeight: '300', 
    bodyWeight: '600', 
    titleLineHeight: 1.0, 
    bodyLineHeight: 1.2, 
    titleSpacing: '0.02em', 
    bodySpacing: '0em', 
    titleTransform: 'none', 
    bodyTransform: 'none',
    patternType: 'grid',
    patternColor: '#FFFFFF',
    patternOpacity: 0.1,
    patternScale: 1.0,
};

// --- Helper Functions ---
const previewText = (html: string) => {
    if (!html) return '';
    // Replace block tags and br with newlines for plain text preview
    let text = html.replace(/<br\s*\/?>/gi, '\n')
                   .replace(/<\/div>/gi, '\n')
                   .replace(/<\/p>/gi, '\n')
                   .replace(/<[^>]+>/g, ''); // Strip remaining tags
    return text.trim();
};

// --- Helper Components ---

const SettingsToggle = ({ title, isOpen, onToggle, children, isDark }: { title: string, isOpen: boolean, onToggle: () => void, children?: React.ReactNode, isDark: boolean }) => (
    <div className={`border-b ${isDark ? 'border-neutral-800' : 'border-gray-200'}`}>
        <button
            onClick={onToggle}
            className={`w-full flex items-center justify-between py-4 text-[10px] font-bold uppercase tracking-widest transition-colors duration-300 ${isDark ? 'text-white hover:text-neutral-300' : 'text-black hover:text-gray-600'}`}
        >
            <span>{title}</span>
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ transition: `transform 400ms ${EASING_PREMIUM}` }}
                className={`${isOpen ? 'rotate-180' : ''}`}
            >
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
        </button>
        <div 
            style={{ transition: `grid-template-rows 400ms ${EASING_PREMIUM}, padding-bottom 400ms ${EASING_PREMIUM}, opacity 400ms ${EASING_PREMIUM}` }}
            className={`grid ${isOpen ? 'grid-rows-[1fr] pb-6 opacity-100' : 'grid-rows-[0fr] pb-0 opacity-0'}`}
        >
            <div className="overflow-hidden min-h-0">
                {children}
            </div>
        </div>
    </div>
);

const RichTextEditor: React.FC<{
    value: string;
    onChange: (html: string) => void;
    className?: string;
    placeholder?: string;
    autoFocus?: boolean;
}> = ({ value, onChange, className, placeholder, autoFocus }) => {
    const contentEditableRef = useRef<HTMLDivElement>(null);
    const isFocused = useRef(false);

    // Sync external value changes to innerHTML only if not focused
    useEffect(() => {
        if (contentEditableRef.current && !isFocused.current && value !== contentEditableRef.current.innerHTML) {
             contentEditableRef.current.innerHTML = value;
        }
    }, [value]);
    
    // Also sync on mount if autoFocus
    useEffect(() => {
        if (autoFocus && contentEditableRef.current) {
            contentEditableRef.current.focus();
            isFocused.current = true;
        }
    }, [autoFocus]);

    const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
        onChange(e.currentTarget.innerHTML);
    };

    return (
        <div 
            ref={contentEditableRef}
            contentEditable
            className={className}
            onInput={handleInput}
            onFocus={() => isFocused.current = true}
            onBlur={() => isFocused.current = false}
            data-placeholder={placeholder}
            style={{ 
                whiteSpace: 'pre-wrap', 
                overflowWrap: 'break-word', 
                wordBreak: 'break-word',
                outline: 'none'
            }}
        />
    );
};

// Pattern Generator Function
const getPatternStyle = (type: string, color: string, scaleFactor: number, opacity: number): React.CSSProperties => {
    if (type === 'none') return {};

    const encodedColor = encodeURIComponent(color);
    const size = 40 * scaleFactor;
    
    const baseStyle: React.CSSProperties = {
        position: 'absolute',
        inset: 0,
        opacity: opacity,
        pointerEvents: 'none',
        zIndex: 0,
    };

    switch (type) {
        case 'grid':
            return {
                ...baseStyle,
                backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
                backgroundSize: `${size}px ${size}px`,
            };
        case 'dots':
            return {
                ...baseStyle,
                backgroundImage: `radial-gradient(${color} 2px, transparent 2px)`,
                backgroundSize: `${size/2}px ${size/2}px`,
            };
        case 'cross':
            return {
                ...baseStyle,
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M5 5l10 10m0-10L5 15' stroke='${encodedColor}' stroke-width='2' fill='none'/%3E%3C/svg%3E")`,
                backgroundSize: `${size}px ${size}px`,
            };
        case 'diagonal':
            return {
                ...baseStyle,
                backgroundImage: `repeating-linear-gradient(45deg, ${color} 0, ${color} 1px, transparent 0, transparent 50%)`,
                backgroundSize: `${size/2}px ${size/2}px`,
            };
        case 'waves':
            return {
                ...baseStyle,
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='40' viewBox='0 0 100 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 20c15 0 25-10 50-10s35 10 50 10v2c-15 0-25-10-50-10s-35 10-50 10v-2z' fill='${encodedColor}' fill-opacity='1'/%3E%3C/svg%3E")`,
                backgroundSize: `${size * 2}px ${size * 0.8}px`,
            };
        case 'checker':
            return {
                ...baseStyle,
                backgroundImage: `linear-gradient(45deg, ${color} 25%, transparent 25%, transparent 75%, ${color} 75%, ${color}), linear-gradient(45deg, ${color} 25%, transparent 25%, transparent 75%, ${color} 75%, ${color})`,
                backgroundPosition: `0 0, ${size/2}px ${size/2}px`,
                backgroundSize: `${size}px ${size}px`,
            };
        case 'stars':
            return {
                ...baseStyle,
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='24' height='24' viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z' fill='${encodedColor}'/%3E%3C/svg%3E")`,
                backgroundSize: `${size}px ${size}px`,
                backgroundRepeat: 'space',
            };
        case 'hearts':
            return {
                ...baseStyle,
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='24' height='24' viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z' fill='${encodedColor}'/%3E%3C/svg%3E")`,
                backgroundSize: `${size}px ${size}px`,
                backgroundRepeat: 'space',
            };
        default:
            return {};
    }
};

const hexToHsv = (hex: string) => {
    hex = hex.replace(/^#/, '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const r = parseInt(hex.substring(0, 2), 16) / 255;
    const g = parseInt(hex.substring(2, 4), 16) / 255;
    const b = parseInt(hex.substring(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    const s = max === 0 ? 0 : d / max;
    const v = max;
    if (max !== min) {
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return { h: h * 360, s: s * 100, v: v * 100, isAchromatic: max === min };
};

const hsvToHex = (h: number, s: number, v: number) => {
    let r, g, b;
    const i = Math.floor(h / 60);
    const f = h / 60 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    switch (i % 6) {
        case 0: r = v; g = t; b = p; break;
        case 1: r = q; g = v; b = p; break;
        case 2: r = p; g = v; b = t; break;
        case 3: r = p; g = q; b = v; break;
        case 4: r = t; g = p; b = v; break;
        case 5: r = v; g = p; b = q; break;
        default: r = 0; g = 0; b = 0;
    }
    const toHex = (x: number) => {
        const hex = Math.round(x * 255).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

const StyleSelectorModal: React.FC<{
    title: string;
    options: { name: string; value: string; label?: string }[];
    currentValue: string;
    onSelect: (val: string) => void;
    onClose: () => void;
    isDark: boolean;
    previewFontFamily?: string; 
    previewWeight?: string;
    type: 'font' | 'weight' | 'casing';
}> = ({ title, options, currentValue, onSelect, onClose, isDark, previewFontFamily, previewWeight, type }) => {
    return (
        <div className="fixed inset-0 z-[2002] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm anim-fade-in" onClick={onClose}>
            <div className={`w-full max-w-sm rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[80vh] anim-scale-in ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-gray-200'}`} onClick={e => e.stopPropagation()}>
                <div className={`p-5 border-b flex justify-between items-center ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
                    <h3 className={`font-bold uppercase tracking-widest text-sm ${isDark ? 'text-white' : 'text-black'}`}>{title}</h3>
                    <button onClick={onClose} className={`p-1 rounded-full transition-colors ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>
                <div className="overflow-y-auto p-2 scrollbar-hide">
                    {options.map((opt) => {
                        const isSelected = opt.value === currentValue;
                        let style: React.CSSProperties = {};
                        if (type === 'font') style = { fontFamily: opt.value };
                        else if (type === 'weight') style = { fontFamily: previewFontFamily, fontWeight: opt.value };
                        else if (type === 'casing') style = { fontFamily: previewFontFamily, fontWeight: previewWeight, textTransform: opt.value as any };
                        
                        return (
                            <button key={opt.value} onClick={() => onSelect(opt.value)} className={`w-full text-left px-6 py-4 rounded-xl mb-1 transition-all duration-300 ${isSelected ? 'bg-lime-400 text-black shadow-lg scale-[1.02]' : (isDark ? 'text-neutral-300 hover:bg-white/5' : 'text-gray-700 hover:bg-gray-100')}`}>
                                <span className="text-lg" style={style}>{opt.label || opt.name}</span>
                                {isSelected && <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

const MiniColorPicker: React.FC<{
    color: string;
    onChange: (color: string) => void;
    onClose: () => void;
    label: string;
    isDark: boolean;
}> = ({ color, onChange, onClose, label, isDark }) => {
    const [hsv, setHsv] = useState(() => hexToHsv(color));
    const [hexInput, setHexInput] = useState(color);
    const [isDraggingMap, setIsDraggingMap] = useState(false);
    const [isDraggingHue, setIsDraggingHue] = useState(false);
    const lastHueRef = useRef(hsv.h);
    const mapRef = useRef<HTMLDivElement>(null);
    const hueRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (color.toUpperCase() !== hexInput.toUpperCase()) {
            const newHsv = hexToHsv(color);
            if (newHsv.isAchromatic) newHsv.h = lastHueRef.current;
            else lastHueRef.current = newHsv.h;
            setHsv(newHsv);
            setHexInput(color);
        }
    }, [color]);

    const handleMapMove = useCallback((e: MouseEvent | TouchEvent) => {
        if (!mapRef.current) return;
        const rect = mapRef.current.getBoundingClientRect();
        const clientX = 'touches' in e ? (e as TouchEvent).touches[0].clientX : (e as MouseEvent).clientX;
        const clientY = 'touches' in e ? (e as TouchEvent).touches[0].clientY : (e as MouseEvent).clientY;
        let x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        let y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
        const newS = x * 100;
        const newV = (1 - y) * 100;
        setHsv(prev => {
            const next = { ...prev, s: newS, v: newV };
            const newHex = hsvToHex(next.h, next.s / 100, next.v / 100);
            setHexInput(newHex);
            onChange(newHex);
            return next;
        });
    }, [onChange]);

    const handleHueMove = useCallback((e: MouseEvent | TouchEvent) => {
        if (!hueRef.current) return;
        const rect = hueRef.current.getBoundingClientRect();
        const clientX = 'touches' in e ? (e as TouchEvent).touches[0].clientX : (e as MouseEvent).clientX;
        let x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const newH = x * 360;
        lastHueRef.current = newH;
        setHsv(prev => {
            const next = { ...prev, h: newH };
            const newHex = hsvToHex(next.h, next.s / 100, next.v / 100);
            setHexInput(newHex);
            onChange(newHex);
            return next;
        });
    }, [onChange]);

    useEffect(() => {
        const up = () => { setIsDraggingMap(false); setIsDraggingHue(false); };
        const move = (e: MouseEvent | TouchEvent) => { if (isDraggingMap) handleMapMove(e); if (isDraggingHue) handleHueMove(e); };
        if (isDraggingMap || isDraggingHue) {
            window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
            window.addEventListener('touchmove', move, { passive: false }); window.addEventListener('touchend', up);
        }
        return () => {
            window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up);
            window.removeEventListener('touchmove', move); window.removeEventListener('touchend', up);
        };
    }, [isDraggingMap, isDraggingHue, handleMapMove, handleHueMove]);

    return (
        <div className="fixed inset-0 z-[1001] flex items-end md:items-center md:justify-end md:pr-10 pb-0 md:pb-0 pointer-events-none">
            <div className="absolute inset-0 bg-transparent pointer-events-auto" onClick={onClose}></div>
            <div className={`relative w-full md:w-80 rounded-t-3xl md:rounded-3xl border shadow-[0_0_50px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col pointer-events-auto anim-slide-up mb-0 md:mb-20 ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-gray-200'}`} onClick={e => e.stopPropagation()}>
                <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
                    <h3 className={`font-bold uppercase tracking-widest text-xs ${isDark ? 'text-white' : 'text-black'}`}>{label}</h3>
                    <button onClick={onClose} className={`p-1 rounded-full transition-colors ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
                </div>
                <div className="p-4 space-y-4">
                    <div ref={mapRef} className={`w-full h-40 relative rounded-xl overflow-hidden cursor-crosshair shadow-inner ${isDark ? 'ring-1 ring-white/10' : 'ring-1 ring-black/10'}`} style={{ backgroundColor: hsvToHex(hsv.h, 1, 1) }} onMouseDown={(e) => { setIsDraggingMap(true); handleMapMove(e as any); }} onTouchStart={(e) => { setIsDraggingMap(true); handleMapMove(e as any); }}>
                        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(to right, #FFF, rgba(255,255,255,0))' }} />
                        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(to top, #000, rgba(0,0,0,0))' }} />
                        <div className={`absolute w-5 h-5 rounded-full border-2 border-white shadow-md -translate-x-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'shadow-black/50' : 'shadow-black/20'}`} style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%`, backgroundColor: hexInput }} />
                    </div>
                    <div ref={hueRef} className={`w-full h-6 relative rounded-full overflow-hidden cursor-ew-resize shadow-inner ${isDark ? 'ring-1 ring-white/10' : 'ring-1 ring-black/10'}`} style={{ background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }} onMouseDown={(e) => { setIsDraggingHue(true); handleHueMove(e as any); }} onTouchStart={(e) => { setIsDraggingHue(true); handleHueMove(e as any); }}>
                        <div className="absolute top-0 bottom-0 w-2 bg-white border border-gray-300 shadow-sm pointer-events-none -translate-x-1/2 rounded-full" style={{ left: `${(hsv.h / 360) * 100}%` }} />
                    </div>
                    <div className={`flex items-center rounded-lg border px-3 py-2 ${isDark ? 'bg-black/50 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                        <span className="opacity-50 mr-2 text-xs">#</span>
                        <input 
                            type="text" 
                            value={hexInput.replace('#', '')} 
                            onChange={(e) => { 
                                const val = e.target.value; 
                                setHexInput(val); 
                                if (/^([0-9A-F]{3}){1,2}$/i.test(val)) { 
                                    const fullHex = '#' + val;
                                    const newHsv = hexToHsv(fullHex); 
                                    if (newHsv.isAchromatic) newHsv.h = lastHueRef.current; 
                                    else lastHueRef.current = newHsv.h; 
                                    setHsv(newHsv); 
                                    onChange(fullHex); 
                                } 
                            }} 
                            className={`bg-transparent w-full focus:outline-none font-mono text-sm uppercase ${isDark ? 'text-white' : 'text-black'}`} 
                            maxLength={6} 
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

const SlidePlate = React.memo<{
    slide: CarouselSlide;
    idx: number;
    total: number;
    zoom: number;
    isExporting?: boolean;
    onTitleChange?: (text: string) => void;
    onBodyChange?: (text: string) => void;
    onImageClick?: () => void;
    onInputFocus?: () => void;
    onInputBlur?: () => void;
}>(({ slide, idx, total, zoom, isExporting = false, onTitleChange, onBodyChange, onImageClick, onInputFocus, onInputBlur }) => {
    const config = slide.config || DEFAULT_CONFIG;
    const width = config.width || 1080;
    const height = config.height || 1350;
    
    const imgSettings = slide.imageSettings || { x: 0, y: 0, scale: 1, rotation: 0 };
    const hasImage = !!slide.image;
    const containerPadding = hasImage ? '100px 75px' : '260px 75px 100px 75px';
    
    // Pattern Style for Text Area
    const patternStyle = getPatternStyle(
        config.patternType || 'none',
        config.patternColor || '#FFFFFF',
        config.patternScale || 1,
        config.patternOpacity || 0.1
    );

    // Apply filters
    const filterStyle = `brightness(${imgSettings.brightness ?? 100}%) contrast(${imgSettings.contrast ?? 100}%) saturate(${imgSettings.saturate ?? 100}%) blur(${imgSettings.blur ?? 0}px)`;

    // Calculate dimensions for split layout (Plate style)
    const TEXT_AREA_HEIGHT = 592;
    const OVERLAP = 50;
    const EFFECTIVE_TEXT_HEIGHT = TEXT_AREA_HEIGHT - OVERLAP;
    const IMAGE_AREA_HEIGHT = height - EFFECTIVE_TEXT_HEIGHT;

    // Check if texts have visible content
    const hasTitle = !!previewText(slide.title);
    const hasBody = !!previewText(slide.body);

    return (
        <div style={{ width: `${width}px`, height: `${height}px`, transform: `scale(${zoom})`, transformOrigin: 'top left', backgroundColor: config.backgroundColor, boxShadow: isExporting ? 'none' : '0px 0px 50px rgba(0,0,0,0.5)', borderRadius: isExporting ? '0px' : '35px', overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
            <div style={{ position: 'absolute', left: '75px', top: '63px', fontFamily: config.bodyFont, fontWeight: config.bodyWeight || '600', fontSize: '50px', color: '#FFFFFF', textShadow: '0 2px 10px rgba(0,0,0,0.3)', zIndex: 40, pointerEvents: 'none' }}>{config.handle}</div>
            <div style={{ position: 'absolute', right: '75px', top: '63px', fontFamily: config.bodyFont, fontWeight: config.bodyWeight || '600', fontSize: '50px', color: '#FFFFFF', textShadow: '0 2px 10px rgba(0,0,0,0.3)', zIndex: 40, pointerEvents: 'none' }}>{idx + 1}/{total}</div>
            {hasImage && (
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${IMAGE_AREA_HEIGHT}px`, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.05)', zIndex: 0 }}>
                    <div style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}>
                        <div style={{ position: 'absolute', inset: 0, transform: `translate(${imgSettings.x}px, ${imgSettings.y}px) rotate(${imgSettings.rotation}deg) scale(${imgSettings.scale})`, transformOrigin: 'center center' }}>
                            <div style={{ width: '100%', height: '100%', backgroundImage: `url(${slide.image})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', filter: filterStyle }}></div>
                            {/* Grain Overlay - Improved Black/White Gaussian Noise */}
                            <div style={{ position: 'absolute', inset: 0, opacity: (imgSettings.grain || 0) / 100, pointerEvents: 'none', backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix type=\'saturate\' values=\'0\'/%3E%3CfeComponentTransfer%3E%3CfeFuncR type=\'linear\' slope=\'3\' intercept=\'-1\'/%3E%3CfeFuncG type=\'linear\' slope=\'3\' intercept=\'-1\'/%3E%3CfeFuncB type=\'linear\' slope=\'3\' intercept=\'-1\'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\' opacity=\'1\'/%3E%3C/svg%3E")' }} />
                        </div>
                    </div>
                </div>
            )}
            <div style={{ width: `${width}px`, height: hasImage ? `${TEXT_AREA_HEIGHT}px` : `${height}px`, backgroundColor: config.textAreaColor, borderRadius: hasImage ? '50px 50px 0px 0px' : '0px', padding: containerPadding, display: 'flex', flexDirection: 'column', gap: '50px', flexShrink: 0, position: 'absolute', bottom: 0, left: 0, zIndex: 10 }}>
                {/* Pattern Overlay Layer inside Text Area */}
                <div style={patternStyle} />
                
                {hasTitle && <div style={{ width: '100%', fontFamily: config.titleFont, fontWeight: config.titleWeight || '300', fontSize: `${config.titleSize}px`, lineHeight: config.titleLineHeight || '100%', letterSpacing: config.titleSpacing || '0.02em', textTransform: (config.titleTransform || 'none') as any, color: config.textColor, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', position: 'relative', zIndex: 1 }} dangerouslySetInnerHTML={{ __html: slide.title }} />}
                {hasBody && <div style={{ width: '100%', fontFamily: config.bodyFont, fontWeight: config.bodyWeight || '600', fontSize: `${config.bodySize}px`, lineHeight: config.bodyLineHeight || '1.2', letterSpacing: config.bodySpacing || '0', textTransform: (config.bodyTransform || 'none') as any, color: config.textColor, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', position: 'relative', zIndex: 1 }} dangerouslySetInnerHTML={{ __html: slide.body.replace(/\n/g, '<br/>') }} />}
            </div>
        </div>
    );
});

const FullScreenEditor: React.FC<{
    slide: CarouselSlide;
    config: CarouselConfig;
    idx: number;
    total: number;
    onClose: () => void;
    onUpdate: (updates: Partial<CarouselSlide>) => void;
}> = ({ slide, config, idx, total, onClose, onUpdate }) => {
    const [settings, setSettings] = useState<CarouselImageSettings>(slide.imageSettings || { x: 0, y: 0, scale: 1, rotation: 0 });
    const [activeTab, setActiveTab] = useState<'TRANSFORM' | 'ADJUST'>('TRANSFORM');
    
    const containerRef = useRef<HTMLDivElement>(null);
    const width = config.width || 1080;
    const height = config.height || 1350;
    
    // Scale Logic
    const [scale, setScale] = useState(0.4);

    const gestureRef = useRef({ startX: 0, startY: 0, initialX: 0, initialY: 0, initialScale: 1, initialRotation: 0, startDist: 0, startAngle: 0, startMidX: 0, startMidY: 0, isDragging: false, isPinching: false });

    // Pattern Style for Editor
    const patternStyle = getPatternStyle(
        config.patternType || 'none',
        config.patternColor || '#FFFFFF',
        config.patternScale || 1,
        config.patternOpacity || 0.1
    );

    // Apply filters
    const filterStyle = `brightness(${settings.brightness ?? 100}%) contrast(${settings.contrast ?? 100}%) saturate(${settings.saturate ?? 100}%) blur(${settings.blur ?? 0}px)`;

    // Calculate dimensions for split layout (Plate style)
    const TEXT_AREA_HEIGHT = 592;
    const OVERLAP = 50;
    const EFFECTIVE_TEXT_HEIGHT = TEXT_AREA_HEIGHT - OVERLAP;
    const IMAGE_AREA_HEIGHT = height - EFFECTIVE_TEXT_HEIGHT;

    // Update scale whenever keyboard state or window size changes
    useEffect(() => {
        const updateScale = () => {
            if (!containerRef.current) return;
            const { width: containerWidth, height: containerHeight } = containerRef.current.getBoundingClientRect();
            
            // Reduced padding
            const padding = 60; 
            
            // Available space
            const availW = containerWidth - padding;
            const availH = containerHeight - padding;

            const scaleX = availW / width;
            const scaleY = availH / height;
            
            // Ensure card fits entirely but maximize size
            setScale(Math.min(scaleX, scaleY));
        };
        
        // Initial update
        updateScale();

        const resizeObserver = new ResizeObserver(updateScale);
        if (containerRef.current) {
            resizeObserver.observe(containerRef.current);
        }
        
        // Also listen to window resize (virtual keyboard)
        window.addEventListener('resize', updateScale);
        
        return () => {
            resizeObserver.disconnect();
            window.removeEventListener('resize', updateScale);
        };
    }, [width, height]);

    const getDistance = (t1: React.Touch, t2: React.Touch) => Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
    const getAngle = (t1: React.Touch, t2: React.Touch) => Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX) * 180 / Math.PI;
    const getMidpoint = (t1: React.Touch, t2: React.Touch) => ({ x: (t1.clientX + t2.clientX) / 2, y: (t1.clientY + t2.clientY) / 2 });

    const handleTouchStart = (e: React.TouchEvent) => {
        if (e.touches.length === 1) {
            gestureRef.current.isDragging = true; gestureRef.current.startX = e.touches[0].clientX; gestureRef.current.startY = e.touches[0].clientY; gestureRef.current.initialX = settings.x; gestureRef.current.initialY = settings.y;
        } else if (e.touches.length === 2) {
            gestureRef.current.isPinching = true; gestureRef.current.isDragging = false;
            const dist = getDistance(e.touches[0], e.touches[1]); const angle = getAngle(e.touches[0], e.touches[1]); const mid = getMidpoint(e.touches[0], e.touches[1]);
            gestureRef.current.startDist = dist; gestureRef.current.startAngle = angle; gestureRef.current.startMidX = mid.x; gestureRef.current.startMidY = mid.y;
            gestureRef.current.initialScale = settings.scale; gestureRef.current.initialRotation = settings.rotation; gestureRef.current.initialX = settings.x; gestureRef.current.initialY = settings.y;
        }
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (e.cancelable) e.preventDefault();
        if (gestureRef.current.isDragging && e.touches.length === 1) {
            const dx = e.touches[0].clientX - gestureRef.current.startX; const dy = e.touches[0].clientY - gestureRef.current.startY;
            setSettings(prev => ({ ...prev, x: gestureRef.current.initialX + dx, y: gestureRef.current.initialY + dy }));
        } else if (gestureRef.current.isPinching && e.touches.length === 2) {
            const dist = getDistance(e.touches[0], e.touches[1]); const angle = getAngle(e.touches[0], e.touches[1]); const mid = getMidpoint(e.touches[0], e.touches[1]);
            const scaleFactor = dist / gestureRef.current.startDist; const angleDiff = angle - gestureRef.current.startAngle;
            const dx = mid.x - gestureRef.current.startMidX; const dy = mid.y - gestureRef.current.startMidY;
            setSettings(prev => ({ ...prev, scale: Math.max(0.1, gestureRef.current.initialScale * scaleFactor), rotation: gestureRef.current.initialRotation + angleDiff, x: gestureRef.current.initialX + dx, y: gestureRef.current.initialY + dy }));
        }
    };

    const handleTouchEnd = () => { gestureRef.current.isDragging = false; gestureRef.current.isPinching = false; };

    const handleSaveAndClose = () => { 
        onUpdate({ imageSettings: settings }); 
        onClose(); 
    };

    const hasImage = !!slide.image;
    
    // Check if texts have visible content
    const hasTitle = !!previewText(slide.title);
    const hasBody = !!previewText(slide.body);

    const renderControl = (
        label: string, 
        value: number, 
        defaultValue: number, 
        onChange: (v: number) => void, 
        rangeProps: React.InputHTMLAttributes<HTMLInputElement>,
        displayValue: string
    ) => {
        const isDefault = value === defaultValue;
        return (
            <div className="flex items-center gap-4 text-white text-xs font-bold uppercase tracking-widest">
                <div className="w-16 flex items-center justify-between flex-shrink-0">
                    <span className="truncate">{label}</span>
                    <button 
                        onClick={() => onChange(defaultValue)} 
                        className={`text-neutral-500 hover:text-white transition-colors duration-300 p-1 ${isDefault ? 'opacity-20 cursor-default' : 'opacity-100 cursor-pointer'}`}
                        disabled={isDefault}
                        title="Reset"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                    </button>
                </div>
                <input 
                    type="range" 
                    value={value} 
                    onChange={(e) => onChange(parseFloat(e.target.value))} 
                    className="flex-grow h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer" 
                    {...rangeProps}
                />
                <span className="w-10 text-right flex-shrink-0">{displayValue}</span>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[1000] bg-black/95 flex flex-col anim-fade-in overflow-hidden touch-none">
             
             {/* Green Pill Action Button */}
             <button 
                onClick={handleSaveAndClose}
                className="absolute top-6 right-6 z-50 bg-[#D0FE18] text-black px-6 py-2 rounded-full font-bold uppercase tracking-widest text-xs shadow-[0_0_20px_rgba(208,254,24,0.4)] hover:scale-105 active:scale-95 transition-transform duration-300 flex items-center gap-2"
                style={{ zIndex: 100 }}
             >
                <span>Done</span>
             </button>
             
             <div 
                ref={containerRef} 
                className="flex-grow relative flex items-center justify-center overflow-hidden touch-none z-10"
                onClick={handleSaveAndClose}
             >
                <div 
                    className="transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] drop-shadow-2xl anim-scale-in"
                    style={{ transform: `scale(${scale})`, transformOrigin: 'center center' }}
                    onClick={e => e.stopPropagation()}
                >
                    <div style={{ width: `${width}px`, height: `${height}px`, backgroundColor: config.backgroundColor, borderRadius: '35px', overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                        
                        <div 
                            style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${IMAGE_AREA_HEIGHT}px`, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.05)', zIndex: 0, cursor: 'move' }}
                            onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}
                        >
                            {slide.image ? (
                                <div className="w-full h-full relative overflow-hidden pointer-events-none">
                                    <div style={{ position: 'absolute', inset: 0, transform: `translate(${settings.x}px, ${settings.y}px) rotate(${settings.rotation}deg) scale(${settings.scale})`, transformOrigin: 'center center' }}>
                                        <div style={{ width: '100%', height: '100%', backgroundImage: `url(${slide.image})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', filter: filterStyle }}></div>
                                        {/* Grain Overlay - Improved Black/White Gaussian Noise */}
                                        <div style={{ position: 'absolute', inset: 0, opacity: (settings.grain || 0) / 100, pointerEvents: 'none', backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix type=\'saturate\' values=\'0\'/%3E%3CfeComponentTransfer%3E%3CfeFuncR type=\'linear\' slope=\'3\' intercept=\'-1\'/%3E%3CfeFuncG type=\'linear\' slope=\'3\' intercept=\'-1\'/%3E%3CfeFuncB type=\'linear\' slope=\'3\' intercept=\'-1\'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\' opacity=\'1\'/%3E%3C/svg%3E")' }} />
                                    </div>
                                    <div className="absolute inset-0 border-2 border-white/20 pointer-events-none grid grid-cols-3 grid-rows-3 z-10">{[...Array(9)].map((_, i) => <div key={i} className="border border-white/10"></div>)}</div>
                                </div>
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400 bg-black/5"><span className="text-4xl font-bold opacity-20 uppercase tracking-widest">No Image</span></div>
                            )}
                        </div>

                        {/* Read-Only Visual Text Container */}
                        <div className="pointer-events-none" style={{ width: `${width}px`, height: hasImage ? `${TEXT_AREA_HEIGHT}px` : `${height}px`, backgroundColor: config.textAreaColor, borderRadius: hasImage ? '50px 50px 0px 0px' : '0px', padding: hasImage ? '100px 75px' : '260px 75px 100px 75px', display: 'flex', flexDirection: 'column', gap: '50px', flexShrink: 0, position: 'absolute', bottom: 0, left: 0, zIndex: 10 }}>
                            {/* Pattern Overlay Layer inside Text Area */}
                            <div style={patternStyle} />

                            {hasTitle && <div style={{ width: '100%', fontFamily: config.titleFont, fontWeight: config.titleWeight || '300', fontSize: `${config.titleSize}px`, lineHeight: config.titleLineHeight || '100%', letterSpacing: config.titleSpacing || '0.02em', textTransform: (config.titleTransform || 'none') as any, color: config.textColor, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', position: 'relative', zIndex: 1 }} dangerouslySetInnerHTML={{ __html: slide.title }} />}
                            {hasBody && <div style={{ width: '100%', fontFamily: config.bodyFont, fontWeight: config.bodyWeight || '600', fontSize: `${config.bodySize}px`, lineHeight: config.bodyLineHeight || '1.2', letterSpacing: config.bodySpacing || '0', textTransform: (config.bodyTransform || 'none') as any, color: config.textColor, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', position: 'relative', zIndex: 1 }} dangerouslySetInnerHTML={{ __html: slide.body.replace(/\n/g, '<br/>') }} />}
                        </div>

                        {/* Overlays always on top for context */}
                        <div style={{ position: 'absolute', left: '75px', top: '63px', fontFamily: config.bodyFont, fontWeight: config.bodyWeight || '600', fontSize: '50px', color: '#FFFFFF', textShadow: '0 2px 20px rgba(0,0,0,0.5)', zIndex: 100, pointerEvents: 'none' }}>{config.handle}</div>
                        <div style={{ position: 'absolute', right: '75px', top: '63px', fontFamily: config.bodyFont, fontWeight: config.bodyWeight || '600', fontSize: '50px', color: '#FFFFFF', textShadow: '0 2px 20px rgba(0,0,0,0.5)', zIndex: 100, pointerEvents: 'none' }}>{idx + 1}/{total}</div>
                    </div>
                </div>
             </div>

             {/* Controls (Bottom Panel) */}
             <div className={`flex-none bg-black/80 backdrop-blur-xl p-4 md:p-6 pb-12 border-t border-white/10 relative z-50 pointer-events-auto transition-all duration-300 max-h-[50vh] overflow-y-auto anim-slide-up`}>
                 
                 {/* Mode Tabs */}
                 <div className="flex justify-center mb-8">
                     <div className="bg-neutral-800 rounded-full p-1 flex">
                         <button 
                            onClick={() => setActiveTab('TRANSFORM')} 
                            className={`px-6 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all duration-300 ${activeTab === 'TRANSFORM' ? 'bg-[#D0FE18] text-black shadow-lg' : 'text-neutral-400 hover:text-white'}`}
                         >
                             Transform
                         </button>
                         <button 
                            onClick={() => setActiveTab('ADJUST')} 
                            className={`px-6 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all duration-300 ${activeTab === 'ADJUST' ? 'bg-[#D0FE18] text-black shadow-lg' : 'text-neutral-400 hover:text-white'}`}
                         >
                             Adjust
                         </button>
                     </div>
                 </div>

                 {activeTab === 'TRANSFORM' && (
                    <div className="flex flex-col gap-8 anim-fade-in pb-4">
                        {renderControl('Zoom', settings.scale, 1, (v) => setSettings({...settings, scale: v}), { min: 0.1, max: 3, step: 0.1 }, `${settings.scale.toFixed(1)}x`)}
                        {renderControl('Rotate', settings.rotation, 0, (v) => setSettings({...settings, rotation: v}), { min: -180, max: 180, step: 1 }, `${Math.round(settings.rotation)}°`)}
                    </div>
                 )}

                 {activeTab === 'ADJUST' && (
                    <div className="flex flex-col gap-8 anim-fade-in pb-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                            {renderControl('Brightness', settings.brightness ?? 100, 100, (v) => setSettings({...settings, brightness: v}), { min: 0, max: 200, step: 5 }, `${settings.brightness ?? 100}%`)}
                            {renderControl('Contrast', settings.contrast ?? 100, 100, (v) => setSettings({...settings, contrast: v}), { min: 0, max: 200, step: 5 }, `${settings.contrast ?? 100}%`)}
                            {renderControl('Saturation', settings.saturate ?? 100, 100, (v) => setSettings({...settings, saturate: v}), { min: 0, max: 200, step: 5 }, `${settings.saturate ?? 100}%`)}
                            {renderControl('Blur', settings.blur ?? 0, 0, (v) => setSettings({...settings, blur: v}), { min: 0, max: 10, step: 0.5 }, `${settings.blur ?? 0}px`)}
                            {renderControl('Grain', settings.grain ?? 0, 0, (v) => setSettings({...settings, grain: v}), { min: 0, max: 100, step: 5 }, `${settings.grain ?? 0}%`)}
                        </div>
                    </div>
                 )}
             </div>
        </div>
    );
};

const SwipeableSlide = React.memo<{
    isActive: boolean;
    zoom: number;
    width: number;
    height: number;
    canDelete: boolean;
    onDelete: () => void;
    onDownload: () => void;
    onClick: () => void;
    children: React.ReactNode;
}>(({ isActive, zoom, width, height, canDelete, onDelete, onDownload, onClick, children }) => {
    const [offsetY, setOffsetY] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [isExiting, setIsExiting] = useState(false); 
    const startY = useRef(0);
    const isVertical = useRef<boolean | null>(null);

    const handleTouchStart = (e: React.TouchEvent) => {
        if (isExiting) return;
        startY.current = e.touches[0].clientY;
        setIsDragging(true);
        isVertical.current = null;
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!isDragging || isExiting) return;
        const currentY = e.touches[0].clientY;
        const deltaY = currentY - startY.current;
        if (isVertical.current === null) {
             if (Math.abs(deltaY) > 5) isVertical.current = true; else return; 
        }
        if (isVertical.current === true) {
            if (e.cancelable) e.preventDefault();
            setOffsetY(deltaY);
        }
    };

    const handleTouchEnd = () => {
        if (isExiting) return;
        setIsDragging(false); isVertical.current = null;
        if (offsetY < -200 && canDelete) { 
            setIsExiting(true); setOffsetY(-1000); 
            setTimeout(() => { onDelete(); setOffsetY(0); setIsExiting(false); }, 300);
        } else if (offsetY > 200) {
            onDownload(); setOffsetY(0);
        } else {
            setOffsetY(0);
        }
    };

    const cardOpacity = Math.max(0.2, 1 - Math.abs(offsetY) / 600);
    const actionProgress = Math.min(1, Math.abs(offsetY) / 200);
    const isUp = offsetY < 0; const isDown = offsetY > 0;

    return (
        <div className={`flex-shrink-0 snap-center relative ${isActive ? 'scale-100' : 'scale-95'}`} style={{ width: width * zoom, height: height * zoom, scrollSnapStop: 'always', opacity: isActive ? 1 : 0.5, transition: isDragging ? 'none' : `opacity ${DURATION_MEDIUM} ease-out, transform ${DURATION_MEDIUM} ${EASING_PREMIUM}` }}>
            {canDelete && (<div className="absolute inset-0 rounded-[35px] pointer-events-none z-0 overflow-hidden flex flex-col justify-end" style={{ opacity: isUp ? actionProgress : 0 }}><div className="absolute inset-0 bg-gradient-to-t from-red-600 via-red-600/50 to-transparent opacity-80" /><div className="relative w-full pb-20 flex flex-col items-center justify-end z-10 transition-transform duration-200" style={{ transform: `scale(${0.5 + actionProgress * 0.5}) translateY(${Math.min(0, (1 - actionProgress) * 50)}px)` }}><div className="w-16 h-16 rounded-full bg-red-600 text-white flex items-center justify-center mb-4 shadow-xl"><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></div><span className="text-white font-black uppercase tracking-widest text-lg drop-shadow-md">Release to Delete</span></div></div>)}
            <div className="absolute inset-0 rounded-[35px] pointer-events-none z-0 overflow-hidden flex flex-col justify-start" style={{ opacity: isDown ? actionProgress : 0 }}><div className="absolute inset-0 bg-gradient-to-b from-[#D0FE18] via-[#D0FE18]/50 to-transparent opacity-80" /><div className="relative w-full pt-20 flex flex-col items-center justify-start z-10 transition-transform duration-200" style={{ transform: `scale(${0.5 + actionProgress * 0.5}) translateY(${Math.max(0, (1 - actionProgress) * -50)}px)` }}><div className="w-16 h-16 rounded-full bg-[#D0FE18] text-black flex items-center justify-center mb-4 shadow-xl"><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg></div><span className="text-black font-black uppercase tracking-widest text-lg drop-shadow-md">Release to Download</span></div></div>
            <div style={{ transform: `translateY(${offsetY}px)`, transition: isDragging ? 'none' : `transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)`, opacity: isExiting ? 0 : cardOpacity, width: '100%', height: '100%', touchAction: 'pan-x pan-y', position: 'relative', zIndex: 10 }} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} onClick={onClick}>
                {children}
            </div>
        </div>
    );
});

const CarouselsSection: React.FC<CarouselsSectionProps> = ({ theme, view, onViewChange, onTextEditing }) => {
  const isDark = theme === 'dark';
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [zoom, setZoom] = useState(0.35);
  const [slides, setSlides] = useState<CarouselSlide[]>([{ id: 'slide-1', title: 'Title', body: 'Body text', image: undefined, config: { ...DEFAULT_CONFIG } }]);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [openSetting, setOpenSetting] = useState<string | null>(null);
  const toggleSetting = (id: string) => setOpenSetting(prev => prev === id ? null : id);
  const [previewHeight, setPreviewHeight] = useState(55);
  const [isDragging, setIsDragging] = useState(false);
  const [isGridMode, setIsGridMode] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const scrollListRef = useRef<HTMLDivElement>(null);
  const [savedColors, setSavedColors] = useState<string[]>(() => { try { const saved = localStorage.getItem('app_saved_colors'); return saved ? JSON.parse(saved) : []; } catch (e) { return []; } });
  
  // NEW: Recent Nicknames History
  const [recentHandles, setRecentHandles] = useState<string[]>(() => { try { const saved = localStorage.getItem('app_recent_handles'); return saved ? JSON.parse(saved) : []; } catch (e) { return []; } });

  const [miniPickerTarget, setMiniPickerTarget] = useState<{ key: keyof CarouselConfig; label: string } | null>(null);
  const [activeStyleSelector, setActiveStyleSelector] = useState<{ type: 'font' | 'weight' | 'casing'; key: keyof CarouselConfig; title: string; contextFont?: string; contextWeight?: string; } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeInput = useRef<'title' | 'body' | null>(null);
  const [isInputActive, setIsInputActive] = useState(false);
  
  const activeSlide = slides[Math.max(0, currentSlideIndex)] || slides[0];
  const activeConfig = activeSlide.config || DEFAULT_CONFIG;

  // INJECT STYLES
  useEffect(() => {
      const styleEl = document.createElement('style');
      styleEl.innerHTML = ANIMATION_STYLES;
      document.head.appendChild(styleEl);
      return () => { document.head.removeChild(styleEl); };
  }, []);

  useEffect(() => { localStorage.setItem('app_saved_colors', JSON.stringify(savedColors)); }, [savedColors]);
  
  // NEW: Save Recent Handles
  useEffect(() => { localStorage.setItem('app_recent_handles', JSON.stringify(recentHandles)); }, [recentHandles]);

  const handleSaveColor = (color: string) => { if (!savedColors.includes(color)) setSavedColors(prev => [color, ...prev].slice(0, 18)); };

  // NEW: Add Recent Handle Helper
  const addRecentHandle = (handle: string) => {
      if (!handle || !handle.trim() || handle === '@username') return;
      setRecentHandles(prev => {
          const unique = prev.filter(h => h !== handle);
          return [handle, ...unique].slice(0, 3);
      });
  };

  const scrollToIndex = (index: number) => {
      const domIndex = index + 1;
      if (scrollListRef.current) {
          const slideEl = scrollListRef.current.children[domIndex] as HTMLElement;
          if (slideEl) slideEl.scrollIntoView({ behavior: 'smooth', inline: 'center' });
      }
  };

  const updateSlide = useCallback((id: string, updates: Partial<CarouselSlide>) => {
      setSlides(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  }, []);

  const updateConfig = useCallback((key: keyof CarouselConfig, value: any) => {
      setSlides(prev => prev.map((slide, index) => 
          index === currentSlideIndex 
              ? { ...slide, config: { ... (slide.config || DEFAULT_CONFIG), [key]: value } }
              : slide
      ));
  }, [currentSlideIndex]);

  const addSlide = () => { 
      const parentSlide = slides[0];
      const baseConfig = parentSlide?.config ? { ...parentSlide.config } : { ...DEFAULT_CONFIG };
      const newSlide: CarouselSlide = { 
          id: `slide-${Date.now()}`, 
          title: 'Title', 
          body: 'Body text', 
          image: undefined, 
          imageSettings: { x: 0, y: 0, scale: 1, rotation: 0 },
          config: baseConfig 
      }; 
      setSlides(prev => [...prev, newSlide]); 
      const newIndex = slides.length; 
      setCurrentSlideIndex(newIndex); 
      setTimeout(() => scrollToIndex(newIndex), 100); 
  };
  
  const addSlideFromPrevious = (e: React.MouseEvent) => {
      e.stopPropagation();
      const lastSlide = slides[slides.length - 1];
      const newSlide: CarouselSlide = {
          id: `slide-${Date.now()}`,
          title: 'Title', 
          body: 'Body text', 
          image: undefined, 
          imageSettings: lastSlide?.imageSettings ? { ...lastSlide.imageSettings } : { x: 0, y: 0, scale: 1, rotation: 0 },
          config: lastSlide?.config ? { ...lastSlide.config } : { ...DEFAULT_CONFIG } 
      };
      setSlides(prev => [...prev, newSlide]); 
      const newIndex = slides.length; 
      setCurrentSlideIndex(newIndex); 
      setTimeout(() => scrollToIndex(newIndex), 100); 
  };

  const deleteSlide = (index: number) => { if (slides.length <= 1) return; const newSlides = slides.filter((_, i) => i !== index); setSlides(newSlides); let newIndex = currentSlideIndex; if (index === currentSlideIndex) newIndex = Math.max(0, index - 1); else if (index < currentSlideIndex) newIndex = currentSlideIndex - 1; setCurrentSlideIndex(newIndex); setTimeout(() => scrollToIndex(newIndex), 50); };
  
  const handleDownloadSingle = async (index: number) => { 
      if (isDownloading) return; 
      setIsDownloading(true); 
      try { 
          const slide = slides[index]; 
          const hiddenContainer = document.createElement('div'); 
          hiddenContainer.style.position = 'fixed'; 
          hiddenContainer.style.left = '-10000px'; 
          hiddenContainer.style.top = '0px'; 
          hiddenContainer.style.zIndex = '-9999'; 
          document.body.appendChild(hiddenContainer); 
          const slideContainer = document.createElement('div'); 
          hiddenContainer.appendChild(slideContainer); 
          const root = createRoot(slideContainer); 
          await new Promise<void>((resolve) => { 
              const slideConfig = slide.config || DEFAULT_CONFIG;
              const zoomLevel = slideConfig.height && slideConfig.height > 1500 ? 0.7 : 1;
              root.render(<div style={{ width: `${slideConfig.width || 1080}px`, height: `${slideConfig.height || 1350}px` }}><SlidePlate slide={slide} idx={index} total={slides.length} zoom={1} isExporting={true} /></div>); 
              setTimeout(resolve, 500); 
          }); 
          const canvas = await html2canvas(slideContainer.firstChild as HTMLElement, { useCORS: true, scale: 2, backgroundColor: null, logging: false, allowTaint: true }); 
          const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png')); 
          if (blob) saveAs(blob, `slide_${index + 1}.png`); 
          root.unmount(); 
          document.body.removeChild(hiddenContainer); 
      } catch (e) { 
          console.error("Single Download failed", e); 
      } finally { 
          setIsDownloading(false); 
      } 
  };

  const handleDownloadAll = async (e?: React.MouseEvent) => { 
      if (e) e.stopPropagation(); 
      if (isDownloading) return; 
      setIsDownloading(true); 
      try { 
          const hiddenContainer = document.createElement('div'); 
          hiddenContainer.style.position = 'fixed'; 
          hiddenContainer.style.left = '-10000px'; 
          hiddenContainer.style.top = '0px'; 
          hiddenContainer.style.zIndex = '-9999'; 
          document.body.appendChild(hiddenContainer); 
          for (let i = 0; i < slides.length; i++) { 
              const slide = slides[i]; 
              const slideContainer = document.createElement('div'); 
              hiddenContainer.appendChild(slideContainer); 
              const root = createRoot(slideContainer); 
              await new Promise<void>((resolve) => { 
                  const slideConfig = slide.config || DEFAULT_CONFIG;
                  root.render(<div style={{ width: `${slideConfig.width || 1080}px`, height: `${slideConfig.height || 1350}px` }}><SlidePlate slide={slide} idx={i} total={slides.length} zoom={1} isExporting={true} /></div>); 
                  setTimeout(resolve, 500); 
              }); 
              const canvas = await html2canvas(slideContainer.firstChild as HTMLElement, { useCORS: true, scale: 2, backgroundColor: null, logging: false, allowTaint: true }); 
              const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png')); 
              if (blob) saveAs(blob, `slide_${i + 1}.png`); 
              root.unmount(); 
              hiddenContainer.removeChild(slideContainer); 
              await new Promise(r => setTimeout(r, 200)); 
          } 
          document.body.removeChild(hiddenContainer); 
      } catch (e) { 
          console.error("Download failed", e); 
      } finally { 
          setIsDownloading(false); 
      } 
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files && e.target.files[0]) { const file = e.target.files[0]; const reader = new FileReader(); reader.onload = (ev) => { if (ev.target?.result) updateSlide(activeSlide.id, { image: ev.target.result as string }); }; reader.readAsDataURL(file); } if (fileInputRef.current) fileInputRef.current.value = ''; };
  
  const handleCardClick = useCallback((idx: number) => { 
      if (currentSlideIndex !== idx) { 
          setCurrentSlideIndex(idx); 
          scrollToIndex(idx); 
      } else if (slides[idx].image) {
          // Only open editor if there is an image to edit
          setEditingSlideId(slides[idx].id);
      }
  }, [currentSlideIndex, slides]);
  
  const dragRef = useRef({ isDragging: false, currentPercent: 55 });
  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
      if (e.cancelable && e.type.startsWith('touch')) e.preventDefault(); 
      setIsDragging(true);
      dragRef.current.isDragging = true;
      if (previewContainerRef.current) previewContainerRef.current.style.transition = 'none';
  };

  useEffect(() => {
    const handleDragMove = (e: MouseEvent | TouchEvent) => {
        if (!dragRef.current.isDragging || !containerRef.current || !previewContainerRef.current) return;
        let clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;
        const containerRect = containerRef.current.getBoundingClientRect();
        let newHeightPercent = ((clientY - containerRect.top) / containerRect.height) * 100;
        newHeightPercent = Math.max(20, Math.min(80, newHeightPercent));
        dragRef.current.currentPercent = newHeightPercent;
        previewContainerRef.current.style.height = `${newHeightPercent}%`;
    };
    const handleDragEnd = () => { 
        if (dragRef.current.isDragging) {
            dragRef.current.isDragging = false;
            setIsDragging(false);
            setPreviewHeight(dragRef.current.currentPercent);
            if (previewContainerRef.current) {
                requestAnimationFrame(() => { if (previewContainerRef.current) previewContainerRef.current.style.transition = ''; });
            }
        }
    };
    if (isDragging) { 
        window.addEventListener('mousemove', handleDragMove, { passive: false }); window.addEventListener('mouseup', handleDragEnd); 
        window.addEventListener('touchmove', handleDragMove, { passive: false }); window.addEventListener('touchend', handleDragEnd); 
        document.body.style.cursor = 'row-resize'; document.body.style.userSelect = 'none'; 
    } else { 
        document.body.style.cursor = ''; document.body.style.userSelect = ''; 
    }
    return () => { 
        window.removeEventListener('mousemove', handleDragMove); window.removeEventListener('mouseup', handleDragEnd); 
        window.removeEventListener('touchmove', handleDragMove); window.removeEventListener('touchend', handleDragEnd); 
    };
  }, [isDragging]);

  useEffect(() => { if (view === 'EDITOR' && previewContainerRef.current) { const observer = new ResizeObserver((entries) => { for (let entry of entries) { const { width, height } = entry.contentRect; const currentConfigWidth = activeConfig.width || 1080; const currentConfigHeight = activeConfig.height || 1350; const scaleX = (width - 40) / currentConfigWidth; const scaleY = (height - 40) / currentConfigHeight; setZoom(Math.max(0.1, Math.min(1.5, Math.min(scaleX, scaleY)))); } }); observer.observe(previewContainerRef.current); return () => observer.disconnect(); } }, [view, activeConfig.width, activeConfig.height]);
  useEffect(() => { const el = scrollListRef.current; if (!el) return; const handleScroll = () => { const center = el.scrollLeft + el.clientWidth / 2; let closest = -2; let minDst = Infinity; Array.from(el.children).forEach((child, i) => { const dist = Math.abs((child as HTMLElement).offsetLeft + (child as HTMLElement).offsetWidth / 2 - center); if (dist < minDst) { minDst = dist; closest = i - 1; } }); if (closest >= -1 && closest < slides.length && closest !== currentSlideIndex) setCurrentSlideIndex(closest); }; let rafId: number | null = null; const onScroll = () => { if (!rafId) rafId = requestAnimationFrame(() => { handleScroll(); rafId = null; }); }; el.addEventListener('scroll', onScroll); return () => { el.removeEventListener('scroll', onScroll); if (rafId) cancelAnimationFrame(rafId); }; }, [slides.length, currentSlideIndex]);
  useEffect(() => { if (view === 'EDITOR') { setCurrentSlideIndex(0); setTimeout(() => scrollToIndex(0), 150); } }, [view]);

  // Handle focus effects
  useEffect(() => {
      if (onTextEditing) onTextEditing(isInputActive);
  }, [isInputActive, onTextEditing]);

  const handleInputFocus = (type: 'title' | 'body') => {
      activeInput.current = type;
      setIsInputActive(true);
  };

  const handleInputDone = () => {
      activeInput.current = null;
      setIsInputActive(false);
  };

  const toggleFormat = (command: string) => {
    document.execCommand(command, false);
  };

  const handleSelectTemplate = (type: 'post' | 'story') => {
      const isStory = type === 'story';
      const width = 1080;
      const height = isStory ? 1920 : 1350;
      
      const newConfig: CarouselConfig = {
          ...DEFAULT_CONFIG,
          width,
          height
      };

      setSlides([{
          id: `slide-${Date.now()}`,
          title: 'Title',
          body: 'Body text',
          image: undefined,
          config: newConfig
      }]);
      onViewChange('EDITOR');
  };

  const renderColorButton = (label: string, colorKey: keyof CarouselConfig) => (
    <div className="flex items-center justify-between">
        <span className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>{label}</span>
        <button
            onClick={(e) => { e.stopPropagation(); setMiniPickerTarget({ key: colorKey, label }); }}
            className={`w-8 h-8 rounded-full border shadow-sm transition-transform active:scale-90 ${isDark ? 'border-neutral-700' : 'border-gray-300'}`}
            style={{ backgroundColor: activeConfig[colorKey] as string }}
        />
    </div>
  );

  if (view === 'GALLERY') {
      return (
          <div className={`flex flex-col h-full w-full p-4 md:p-8 overflow-y-auto pb-32 transition-colors duration-500 ${isDark ? 'bg-black text-white' : 'bg-white text-black'}`}>
              <div className="max-w-4xl mx-auto w-full space-y-8 anim-fade-in">
                  <div className={`border-b pb-6 ${isDark ? 'border-neutral-800' : 'border-gray-200'}`}><h2 className="text-2xl font-condensed font-bold tracking-widest mb-1">CAROUSEL TEMPLATES</h2><p className={`text-xs ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>Select a starting point for your design.</p></div>
                  <div className="grid grid-cols-2 gap-6">
                      
                      {/* 3:4 Insta Post Template */}
                      <div onClick={() => handleSelectTemplate('post')} className={`group cursor-pointer rounded-2xl overflow-hidden border aspect-square flex flex-col items-center justify-center relative transition-all duration-300 hover:-translate-y-1 shadow-xl hover:shadow-2xl ${isDark ? 'bg-neutral-900 border-neutral-800 hover:border-lime-400' : 'bg-gray-50 border-gray-200 hover:border-black'}`}>
                          <div className={`w-12 h-16 border-2 rounded mb-4 transition-colors duration-300 ${isDark ? 'border-neutral-600 group-hover:border-lime-400' : 'border-gray-400 group-hover:border-black'}`}></div>
                          <span className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-white' : 'text-black'}`}>3 x 4 Insta Post</span>
                      </div>

                      {/* 9:16 Instastories Template */}
                      <div onClick={() => handleSelectTemplate('story')} className={`group cursor-pointer rounded-2xl overflow-hidden border aspect-square flex flex-col items-center justify-center relative transition-all duration-300 hover:-translate-y-1 shadow-xl hover:shadow-2xl ${isDark ? 'bg-neutral-900 border-neutral-800 hover:border-lime-400' : 'bg-gray-50 border-gray-200 hover:border-black'}`}>
                          <div className={`w-9 h-16 border-2 rounded mb-4 transition-colors duration-300 ${isDark ? 'border-neutral-600 group-hover:border-lime-400' : 'border-gray-400 group-hover:border-black'}`}></div>
                          <span className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-white' : 'text-black'}`}>9 x 16 Instastories</span>
                      </div>

                      <div className={`rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-8 opacity-50 aspect-square ${isDark ? 'border-neutral-800 bg-neutral-900/20' : 'border-gray-50/50'}`}><span className="text-xs font-bold uppercase tracking-widest">More Templates Coming Soon</span></div>
                  </div>
              </div>
          </div>
      );
  }

  const editingSlide = slides.find(s => s.id === editingSlideId);
  const editingSlideIndex = slides.findIndex(s => s.id === editingSlideId);

  // Calculate zoom for Full Screen Preview Mode
  // Use config dimensions if available, otherwise default
  const currentConfigWidth = activeConfig.width || 1080;
  const currentConfigHeight = activeConfig.height || 1350;
  const previewZoom = Math.min(window.innerWidth / currentConfigWidth, window.innerHeight / currentConfigHeight);

  return (
    <div ref={containerRef} className={`flex flex-col h-full w-full overflow-hidden transition-colors duration-500 ${isDark ? 'bg-black text-white' : 'bg-white text-black'}`}>
        {editingSlide && (
            <FullScreenEditor 
                slide={editingSlide} 
                config={editingSlide.config || DEFAULT_CONFIG} 
                idx={editingSlideIndex} 
                total={slides.length} 
                onClose={() => setEditingSlideId(null)} 
                onUpdate={(updates) => updateSlide(editingSlide.id, updates)} 
            />
        )}
        
        {/* BIG TEXT EDITOR PANEL */}
        {isInputActive && (
            <div className={`fixed bottom-0 left-0 right-0 z-[150] p-4 pb-safe border-t shadow-[0_-10px_40px_rgba(0,0,0,0.3)] anim-slide-up flex flex-col max-h-[50vh] ${isDark ? 'bg-[#121212] border-neutral-800' : 'bg-white border-gray-200'}`}>
                <div className="flex justify-between items-center mb-4 flex-shrink-0">
                    <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>
                        Editing {activeInput.current === 'title' ? 'Headline' : 'Body Text'}
                    </span>
                    <button 
                        onClick={handleInputDone} 
                        className="bg-[#D0FE18] text-black px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-[#bcf000] active:scale-95 transition-all duration-300 shadow-lg"
                    >
                        Done
                    </button>
                </div>
                
                {/* FORMATTING TOOLBAR */}
                {activeInput.current === 'body' && (
                    <div className="flex items-center gap-2 mb-4 overflow-x-auto scrollbar-hide flex-shrink-0">
                        <button onMouseDown={(e) => { e.preventDefault(); toggleFormat('bold'); }} className={`w-8 h-8 rounded-lg font-bold flex items-center justify-center transition-colors ${isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-gray-100 hover:bg-gray-200 text-black'}`}>B</button>
                        <button onMouseDown={(e) => { e.preventDefault(); toggleFormat('italic'); }} className={`w-8 h-8 rounded-lg italic flex items-center justify-center transition-colors ${isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-gray-100 hover:bg-gray-200 text-black'}`}>I</button>
                        <button onMouseDown={(e) => { e.preventDefault(); toggleFormat('underline'); }} className={`w-8 h-8 rounded-lg underline flex items-center justify-center transition-colors ${isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-gray-100 hover:bg-gray-200 text-black'}`}>U</button>
                        <button onMouseDown={(e) => { e.preventDefault(); toggleFormat('strikethrough'); }} className={`w-8 h-8 rounded-lg line-through flex items-center justify-center transition-colors ${isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-gray-100 hover:bg-gray-200 text-black'}`}>S</button>
                    </div>
                )}

                <RichTextEditor
                    autoFocus
                    value={activeInput.current === 'title' ? activeSlide.title : activeSlide.body}
                    onChange={(html) => updateSlide(activeSlide.id, activeInput.current === 'title' ? { title: html } : { body: html })}
                    className={`w-full flex-grow rounded-xl p-4 text-base focus:outline-none resize-none transition-colors duration-300 overflow-y-auto scrollbar-hide ${isDark ? 'bg-black text-white border border-white/10' : 'bg-gray-50 text-black border border-gray-200'}`}
                    placeholder={`Type your ${activeInput.current}...`}
                />
            </div>
        )}
        
        {miniPickerTarget && (
            <MiniColorPicker 
                color={activeConfig[miniPickerTarget.key] as string} 
                onChange={(c) => updateConfig(miniPickerTarget.key, c)} 
                onClose={() => { if (miniPickerTarget) handleSaveColor(activeConfig[miniPickerTarget.key] as string); setMiniPickerTarget(null); }} 
                label={miniPickerTarget.label} 
                isDark={isDark} 
            />
        )}

        {activeStyleSelector && <StyleSelectorModal title={activeStyleSelector.title} options={activeStyleSelector.type === 'font' ? FONTS : activeStyleSelector.type === 'weight' ? WEIGHTS : CASINGS} currentValue={activeConfig[activeStyleSelector.key] as string} onSelect={(val) => { updateConfig(activeStyleSelector.key, val); setActiveStyleSelector(null); }} onClose={() => setActiveStyleSelector(null)} isDark={isDark} previewFontFamily={activeStyleSelector.contextFont} previewWeight={activeStyleSelector.contextWeight} type={activeStyleSelector.type} />}
        {isDownloading && <div className="absolute inset-0 z-[2000] bg-black/80 flex items-center justify-center flex-col gap-4 anim-fade-in backdrop-blur-sm"><div className="w-12 h-12 border-4 border-lime-400 border-t-transparent rounded-full animate-spin"></div><div className="text-lime-400 font-bold uppercase tracking-widest text-sm">Saving Images...</div></div>}
        
        {isGridMode && (
            <div className="fixed inset-0 z-[2000] bg-black flex flex-col items-center justify-center anim-fade-in">
                <button 
                    onClick={() => setIsGridMode(false)}
                    className="absolute top-6 right-6 z-50 bg-[#D0FE18] text-black px-6 py-2 rounded-full font-bold uppercase tracking-widest text-xs shadow-[0_0_20px_rgba(208,254,24,0.4)] hover:scale-105 active:scale-95 transition-transform duration-300"
                >
                    Close
                </button>
                <div className="w-full h-full flex overflow-x-auto snap-x snap-mandatory scrollbar-hide">
                     <div className="flex w-full h-full">
                        {slides.map((slide, idx) => (
                            <div key={slide.id} className="min-w-full h-full flex items-center justify-center snap-center bg-black">
                                 <SlidePlate 
                                    slide={slide} 
                                    idx={idx} 
                                    total={slides.length} 
                                    zoom={previewZoom} 
                                    isExporting={true} // Removes borders and shadows for clean full screen view
                                />
                            </div>
                        ))}
                     </div>
                </div>
            </div>
        )}

        <div 
            ref={previewContainerRef} 
            style={{ height: `${previewHeight}%` }} 
            className={`flex-shrink-0 relative flex flex-col z-10 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${isDragging ? 'pointer-events-none' : ''} ${isDark ? 'bg-black' : 'bg-gray-100'}`}
        >
            <div ref={scrollListRef} className="flex-grow flex items-center overflow-x-auto overflow-y-hidden snap-x snap-mandatory scrollbar-hide px-[20vw] md:px-[35vw] pointer-events-auto" style={{ gap: '40px' }}>
                <div className={`flex-shrink-0 snap-center relative border-4 border-dashed rounded-[35px] transition-[border-color,box-shadow,opacity] duration-500 ${currentSlideIndex === -1 ? 'opacity-100 border-lime-400 shadow-[0_0_30px_rgba(208,254,24,0.15)]' : 'opacity-100 border-neutral-700'}`} style={{ width: (activeConfig.width || 1080) * zoom, height: (activeConfig.height || 1350) * zoom, scrollSnapStop: 'always' }}>
                    <div style={{ width: `${activeConfig.width || 1080}px`, height: `${activeConfig.height || 1350}px`, transform: `scale(${zoom})`, transformOrigin: 'top left', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <div className="flex flex-col items-center gap-10">
                            <button onClick={handleDownloadAll} className="group flex items-center gap-6 px-16 py-8 bg-[#D0FE18] hover:bg-[#bcf000] text-black rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 z-20">
                                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v4"></path>
                                    <polyline points="7 10 12 15 17 10"></polyline>
                                    <line x1="12" y1="15" x2="12" y2="3"></line>
                                </svg>
                                <span className="text-xl font-bold uppercase tracking-widest">Download All</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Render Slides */}
                {slides.map((slide, idx) => (
                    <SwipeableSlide 
                        key={slide.id} 
                        isActive={idx === currentSlideIndex} 
                        zoom={zoom} 
                        width={slide.config?.width || 1080}
                        height={slide.config?.height || 1350}
                        canDelete={slides.length > 1}
                        onDelete={() => deleteSlide(idx)}
                        onDownload={() => handleDownloadSingle(idx)}
                        onClick={() => handleCardClick(idx)}
                    >
                        <SlidePlate 
                            slide={slide} 
                            idx={idx} 
                            total={slides.length} 
                            zoom={zoom} // Pass the calculated zoom!
                        />
                    </SwipeableSlide>
                ))}

                {/* Add Slide Button */}
                <div className={`flex-shrink-0 snap-center relative border-4 border-dashed rounded-[35px] transition-colors duration-300 ${isDark ? 'border-neutral-800 hover:border-white/30' : 'border-gray-200 hover:border-black/30'}`} style={{ width: (activeConfig.width || 1080) * zoom, height: (activeConfig.height || 1350) * zoom, scrollSnapStop: 'always' }}>
                     <button onClick={addSlideFromPrevious} className="w-full h-full flex flex-col items-center justify-center gap-4 opacity-50 hover:opacity-100 transition-opacity duration-300">
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center ${isDark ? 'bg-neutral-800 text-white' : 'bg-gray-100 text-black'}`}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                        </div>
                        <span className={`text-sm font-bold uppercase tracking-widest ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Add Slide</span>
                     </button>
                </div>

            </div>
        </div>

        {/* --- DRAG HANDLE / SPLITTER --- */}
        <div 
            className={`w-full h-6 flex items-center justify-center cursor-row-resize flex-shrink-0 z-20 -mt-3 relative touch-none transition-opacity duration-300 ${isDragging ? 'opacity-100' : 'opacity-50 hover:opacity-100'}`}
            onMouseDown={handleDragStart}
            onTouchStart={handleDragStart}
        >
            <div className={`w-10 h-1 rounded-full shadow-sm ${isDark ? 'bg-white/20' : 'bg-black/20'}`}></div>
        </div>

        <div className={`flex-grow overflow-y-auto scrollbar-hide pb-32 ${isDark ? 'bg-black' : 'bg-gray-50'}`}>
            <div className="max-w-4xl mx-auto w-full p-6 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 anim-slide-up" style={{ animationDelay: '100ms' }}>
                    <div className={`space-y-6 ${currentSlideIndex === -1 ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                        
                        {/* COMPACT IMAGE UPLOAD SECTION */}
                        <div className="space-y-2">
                            <label className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>Image Asset</label>
                            
                            {activeSlide.image ? (
                                <div className={`flex items-center gap-3 p-1.5 rounded-xl border transition-all duration-300 ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-gray-200'}`}>
                                    {/* Thumbnail */}
                                    <div 
                                        className="relative w-14 h-14 flex-shrink-0 rounded-lg overflow-hidden cursor-pointer group"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <img src={activeSlide.image} alt="Slide Asset" className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                                        </div>
                                    </div>

                                    {/* Info */}
                                    <div className="flex-grow flex items-center justify-between pr-1">
                                        <div className="flex flex-col px-1">
                                            <span className={`text-[10px] font-bold uppercase ${isDark ? 'text-white' : 'text-black'}`}>Uploaded</span>
                                            <span className={`text-[9px] ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Tap thumb to replace</span>
                                        </div>
                                        
                                        <div className="flex items-center gap-2">
                                            <button 
                                                onClick={() => updateSlide(activeSlide.id, { image: undefined })}
                                                className="p-2.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-300 shadow-sm active:scale-95 flex items-center gap-2 group"
                                                title="Remove Image"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <button 
                                    onClick={() => fileInputRef.current?.click()} 
                                    className={`w-full py-3 rounded-xl border border-dashed flex items-center justify-center gap-3 transition-all duration-300 group ${isDark ? 'border-neutral-800 bg-neutral-900/50 hover:bg-neutral-900 hover:border-lime-400' : 'border-gray-300 bg-gray-50 hover:bg-white hover:border-blue-500'}`}
                                >
                                    <div className={`p-1.5 rounded-full duration-300 ${isDark ? 'bg-neutral-800 group-hover:bg-lime-400 group-hover:text-black text-neutral-400' : 'bg-gray-200 text-gray-500 group-hover:bg-blue-500 group-hover:text-white'}`}>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                                    </div>
                                    <span className={`text-[10px] font-bold uppercase tracking-widest duration-300 ${isDark ? 'text-neutral-500 group-hover:text-white' : 'text-gray-400 group-hover:text-black'}`}>Select Image</span>
                                </button>
                            )}
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                        </div>
                    </div>
                    
                    <div className="space-y-0">
                        <SettingsToggle title="Content" isOpen={openSetting === 'content'} onToggle={() => toggleSetting('content')} isDark={isDark}>
                            <div className="space-y-2 pt-2 pb-2">
                                {/* Headline Input Trigger */}
                                <div
                                    onClick={() => handleInputFocus('title')}
                                    className={`w-full rounded-xl px-4 py-4 text-sm font-bold border cursor-text whitespace-pre-wrap overflow-y-auto max-h-32 scrollbar-hide transition-all duration-200 group ${isDark ? 'bg-neutral-900 border-neutral-800 hover:border-neutral-700 text-white' : 'bg-white border-gray-200 hover:border-gray-300 text-black'}`}
                                >
                                    {activeSlide.title && activeSlide.title.replace(/<[^>]*>/g, '').trim() !== '' ? (
                                        <span>{previewText(activeSlide.title)}</span>
                                    ) : (
                                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-neutral-600 group-hover:text-neutral-500' : 'text-gray-400 group-hover:text-gray-300'}`}>Headline</span>
                                    )}
                                </div>
                                
                                {/* Body Input Trigger */}
                                <div
                                    onClick={() => handleInputFocus('body')}
                                    className={`w-full rounded-xl px-4 py-4 text-sm border cursor-text whitespace-pre-wrap overflow-y-auto max-h-40 scrollbar-hide transition-all duration-200 group ${isDark ? 'bg-neutral-900 border-neutral-800 hover:border-neutral-700 text-white' : 'bg-white border-gray-200 hover:border-gray-300 text-black'}`}
                                >
                                    {activeSlide.body && activeSlide.body.replace(/<[^>]*>/g, '').trim() !== '' ? (
                                        <span>{previewText(activeSlide.body)}</span>
                                    ) : (
                                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-neutral-600 group-hover:text-neutral-500' : 'text-gray-400 group-hover:text-gray-300'}`}>Body Text</span>
                                    )}
                                </div>
                            </div>
                        </SettingsToggle>
                        <SettingsToggle title="Theme Colors" isOpen={openSetting === 'colors'} onToggle={() => toggleSetting('colors')} isDark={isDark}>
                             <div className="grid grid-cols-1 gap-4 pt-2 pb-2">
                                {renderColorButton('Background', 'backgroundColor')}
                                {renderColorButton('Text Box', 'textAreaColor')}
                                {renderColorButton('Text Color', 'textColor')}
                            </div>
                        </SettingsToggle>

                        <SettingsToggle title="Typography" isOpen={openSetting === 'typography'} onToggle={() => toggleSetting('typography')} isDark={isDark}>
                             <div className="space-y-6 pt-2 pb-2">
                                {/* Headline Typography */}
                                <div className="space-y-3">
                                    <div className={`text-[10px] font-black uppercase tracking-[0.2em] opacity-50 ${isDark ? 'text-white' : 'text-black'}`}>Headline</div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <button onClick={() => setActiveStyleSelector({ type: 'font', key: 'titleFont', title: 'Headline Font' })} className={`text-left px-3 py-2 rounded-lg border text-xs font-bold truncate ${isDark ? 'border-neutral-700 hover:bg-white/5' : 'border-gray-300 hover:bg-gray-100'}`} style={{ fontFamily: activeConfig.titleFont }}>
                                            {FONTS.find(f => f.value === activeConfig.titleFont)?.name || 'Font'}
                                        </button>
                                        <button onClick={() => setActiveStyleSelector({ type: 'weight', key: 'titleWeight', title: 'Headline Weight', contextFont: activeConfig.titleFont })} className={`text-left px-3 py-2 rounded-lg border text-xs font-bold ${isDark ? 'border-neutral-700 hover:bg-white/5' : 'border-gray-300 hover:bg-gray-100'}`} style={{ fontFamily: activeConfig.titleFont, fontWeight: activeConfig.titleWeight }}>
                                            {WEIGHTS.find(w => w.value === activeConfig.titleWeight)?.name || 'Weight'}
                                        </button>
                                    </div>
                                    <div className="flex gap-4 items-center">
                                        <span className={`text-[9px] uppercase font-bold w-12 ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Size</span>
                                        <input type="range" min="20" max="200" value={activeConfig.titleSize} onChange={(e) => updateConfig('titleSize', parseInt(e.target.value))} className="flex-grow h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer" />
                                        <span className={`text-[9px] w-8 text-right ${isDark ? 'text-white' : 'text-black'}`}>{activeConfig.titleSize}</span>
                                    </div>
                                    <div className="flex gap-4 items-center">
                                        <span className={`text-[9px] uppercase font-bold w-12 ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Height</span>
                                        <input type="range" min="0.8" max="2" step="0.1" value={activeConfig.titleLineHeight} onChange={(e) => updateConfig('titleLineHeight', parseFloat(e.target.value))} className="flex-grow h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer" />
                                        <span className={`text-[9px] w-8 text-right ${isDark ? 'text-white' : 'text-black'}`}>{activeConfig.titleLineHeight}</span>
                                    </div>
                                     <button onClick={() => setActiveStyleSelector({ type: 'casing', key: 'titleTransform', title: 'Headline Case', contextFont: activeConfig.titleFont, contextWeight: activeConfig.titleWeight })} className={`w-full text-center px-3 py-2 rounded-lg border text-xs font-bold uppercase tracking-widest ${isDark ? 'border-neutral-700 hover:bg-white/5' : 'border-gray-300 hover:bg-gray-100'}`}>
                                        {CASINGS.find(c => c.value === activeConfig.titleTransform)?.name || 'Casing'}
                                    </button>
                                </div>
                                <div className={`h-px w-full ${isDark ? 'bg-neutral-800' : 'bg-gray-200'}`}></div>
                                {/* Body Typography */}
                                <div className="space-y-3">
                                    <div className={`text-[10px] font-black uppercase tracking-[0.2em] opacity-50 ${isDark ? 'text-white' : 'text-black'}`}>Body Text</div>
                                     <div className="grid grid-cols-2 gap-4">
                                        <button onClick={() => setActiveStyleSelector({ type: 'font', key: 'bodyFont', title: 'Body Font' })} className={`text-left px-3 py-2 rounded-lg border text-xs font-bold truncate ${isDark ? 'border-neutral-700 hover:bg-white/5' : 'border-gray-300 hover:bg-gray-100'}`} style={{ fontFamily: activeConfig.bodyFont }}>
                                            {FONTS.find(f => f.value === activeConfig.bodyFont)?.name || 'Font'}
                                        </button>
                                        <button onClick={() => setActiveStyleSelector({ type: 'weight', key: 'bodyWeight', title: 'Body Weight', contextFont: activeConfig.bodyFont })} className={`text-left px-3 py-2 rounded-lg border text-xs font-bold ${isDark ? 'border-neutral-700 hover:bg-white/5' : 'border-gray-300 hover:bg-gray-100'}`} style={{ fontFamily: activeConfig.bodyFont, fontWeight: activeConfig.bodyWeight }}>
                                            {WEIGHTS.find(w => w.value === activeConfig.bodyWeight)?.name || 'Weight'}
                                        </button>
                                    </div>
                                    <div className="flex gap-4 items-center">
                                        <span className={`text-[9px] uppercase font-bold w-12 ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Size</span>
                                        <input type="range" min="12" max="100" value={activeConfig.bodySize} onChange={(e) => updateConfig('bodySize', parseInt(e.target.value))} className="flex-grow h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer" />
                                        <span className={`text-[9px] w-8 text-right ${isDark ? 'text-white' : 'text-black'}`}>{activeConfig.bodySize}</span>
                                    </div>
                                    <div className="flex gap-4 items-center">
                                        <span className={`text-[9px] uppercase font-bold w-12 ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Height</span>
                                        <input type="range" min="0.8" max="2" step="0.1" value={activeConfig.bodyLineHeight} onChange={(e) => updateConfig('bodyLineHeight', parseFloat(e.target.value))} className="flex-grow h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer" />
                                        <span className={`text-[9px] w-8 text-right ${isDark ? 'text-white' : 'text-black'}`}>{activeConfig.bodyLineHeight}</span>
                                    </div>
                                </div>
                             </div>
                        </SettingsToggle>

                        <SettingsToggle title="Pattern Overlay" isOpen={openSetting === 'patterns'} onToggle={() => toggleSetting('patterns')} isDark={isDark}>
                             <div className="space-y-4 pt-2 pb-2">
                                <div className="grid grid-cols-4 gap-2">
                                    {PATTERNS.map(p => (
                                        <button
                                            key={p.type}
                                            onClick={() => updateConfig('patternType', p.type)}
                                            className={`aspect-square rounded-lg border flex items-center justify-center transition-all ${activeConfig.patternType === p.type ? 'border-lime-400 bg-lime-400/20 text-lime-400' : (isDark ? 'border-neutral-800 bg-neutral-900 text-neutral-500 hover:bg-neutral-800' : 'border-gray-200 bg-white text-gray-400 hover:bg-gray-50')}`}
                                            title={p.label}
                                        >
                                            <div className="w-full h-full opacity-50" style={getPatternStyle(p.type, isDark ? '#FFF' : '#000', 0.5, 1) as React.CSSProperties}></div>
                                        </button>
                                    ))}
                                </div>
                                {activeConfig.patternType !== 'none' && (
                                    <div className="space-y-4 pt-2 border-t border-dashed border-gray-700">
                                         {renderColorButton('Pattern Color', 'patternColor')}
                                         <div className="flex gap-4 items-center">
                                            <span className={`text-[9px] uppercase font-bold w-12 ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Opacity</span>
                                            <input type="range" min="0" max="1" step="0.05" value={activeConfig.patternOpacity} onChange={(e) => updateConfig('patternOpacity', parseFloat(e.target.value))} className="flex-grow h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer" />
                                        </div>
                                         <div className="flex gap-4 items-center">
                                            <span className={`text-[9px] uppercase font-bold w-12 ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Scale</span>
                                            <input type="range" min="0.2" max="3" step="0.1" value={activeConfig.patternScale} onChange={(e) => updateConfig('patternScale', parseFloat(e.target.value))} className="flex-grow h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer" />
                                        </div>
                                    </div>
                                )}
                             </div>
                        </SettingsToggle>

                        <SettingsToggle title="Usernames" isOpen={openSetting === 'usernames'} onToggle={() => toggleSetting('usernames')} isDark={isDark}>
                             <div className="space-y-4 pt-2 pb-2">
                                <div className="space-y-2">
                                    {recentHandles.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mb-2">
                                            {recentHandles.map(h => (
                                                <button 
                                                    key={h}
                                                    onClick={() => updateConfig('handle', h)}
                                                    className={`px-2 py-1 rounded text-[9px] border transition-colors ${isDark ? 'border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-600' : 'border-gray-200 text-gray-500 hover:text-black hover:border-gray-400'}`}
                                                >
                                                    {h}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    <input 
                                        type="text" 
                                        value={activeConfig.handle} 
                                        onChange={(e) => updateConfig('handle', e.target.value)} 
                                        onBlur={(e) => addRecentHandle(e.target.value)}
                                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold bg-transparent border focus:outline-none ${isDark ? 'border-neutral-700 text-white focus:border-lime-400' : 'border-gray-300 text-black focus:border-blue-500'}`} 
                                        placeholder="@username"
                                    />
                                </div>
                             </div>
                        </SettingsToggle>

                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};

export default CarouselsSection;
