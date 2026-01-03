import React, { useState, useEffect, useRef } from 'react';
import { 
  CreateConfig, 
  UploadedImage, 
  BrandBook, 
  Theme, 
  FormatPreset, 
  ModelType, 
  AspectRatio, 
  Resolution, 
  GeneratedImage, 
  BrandBookIcon 
} from '../types';
import { generateImageContent, describeImage } from '../services/geminiService';

// --- Helper Components ---

const CameraModal: React.FC<{ onClose: () => void; onCapture: (file: File) => void }> = ({ onClose, onCapture }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [isStreaming, setIsStreaming] = useState(false);

    useEffect(() => {
        let stream: MediaStream | null = null;
        
        const startCamera = async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ 
                    video: { facingMode: 'environment' },
                    audio: false
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.onloadedmetadata = () => {
                        setIsStreaming(true);
                        videoRef.current?.play();
                    };
                }
            } catch (err) {
                console.error("Camera access error:", err);
                setError("Could not access camera. Please check permissions.");
            }
        };

        startCamera();

        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    const handleCapture = () => {
        if (!videoRef.current || !isStreaming) return;
        const video = videoRef.current;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(video, 0, 0);
            canvas.toBlob((blob) => {
                if (blob) {
                    const file = new File([blob], `camera_capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
                    onCapture(file);
                    onClose();
                }
            }, 'image/jpeg', 0.9);
        }
    };

    return (
        <div className="fixed inset-0 z-[200] bg-black flex flex-col items-center justify-center animate-fade-in">
             <div className="relative w-full h-full flex flex-col">
                {/* Video Feed */}
                <div className="flex-grow relative bg-black flex items-center justify-center overflow-hidden">
                    {error ? (
                        <div className="text-white text-center p-6">
                            <p className="text-red-500 mb-2 font-bold">Error</p>
                            <p className="text-sm opacity-70">{error}</p>
                        </div>
                    ) : (
                        <video 
                            ref={videoRef} 
                            autoPlay 
                            playsInline 
                            className="w-full h-full object-cover" 
                        />
                    )}
                </div>

                {/* Controls */}
                <div className="absolute bottom-0 left-0 right-0 p-8 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent">
                    <button 
                        onClick={onClose}
                        className="p-4 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>

                    <button 
                        onClick={handleCapture}
                        disabled={!isStreaming}
                        className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center disabled:opacity-50"
                    >
                        <div className="w-16 h-16 bg-white rounded-full transition-transform active:scale-90"></div>
                    </button>

                    <div className="w-14"></div> {/* Spacer for balance */}
                </div>
             </div>
        </div>
    );
};

const ImageViewer: React.FC<{
  image: GeneratedImage;
  onClose: () => void;
  onUpscale: () => void;
  onReuse: () => void;
}> = ({ image, onClose, onUpscale, onReuse }) => {
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
  const transformRef = useRef(transform);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Update ref to avoid stale closures in event listeners
  useEffect(() => {
      transformRef.current = transform;
  }, [transform]);

  // Gesture State
  const gestureRef = useRef({
      startScale: 1,
      startTransform: { x: 0, y: 0, scale: 1 },
      startDist: 0,
      pivotX: 0,
      pivotY: 0,
      startRect: { left: 0, top: 0 },
      
      // 1-finger pan state
      initialTouchX: 0,
      initialTouchY: 0,
      startX: 0,
      startY: 0,
      
      isPinching: false,
      isPanning: false,
      startTime: 0
  });

  const getDistance = (touches: TouchList) => {
      return Math.hypot(
          touches[0].clientX - touches[1].clientX,
          touches[0].clientY - touches[1].clientY
      );
  };

  const getMidpoint = (touches: TouchList) => {
      return {
          x: (touches[0].clientX + touches[1].clientX) / 2,
          y: (touches[0].clientY + touches[1].clientY) / 2
      };
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
        gestureRef.current.startTime = Date.now();
        const currentTransform = transformRef.current;

        if (e.touches.length === 2 && imgRef.current) {
            // Pinch Start
            const rect = imgRef.current.getBoundingClientRect();
            const mid = getMidpoint(e.touches);
            
            gestureRef.current.isPinching = true;
            gestureRef.current.isPanning = false;
            gestureRef.current.startDist = getDistance(e.touches);
            gestureRef.current.startScale = currentTransform.scale;
            gestureRef.current.startTransform = { ...currentTransform };
            
            // Calculate pivot point relative to the image's top-left (unscaled)
            gestureRef.current.pivotX = (mid.x - rect.left) / currentTransform.scale;
            gestureRef.current.pivotY = (mid.y - rect.top) / currentTransform.scale;
            gestureRef.current.startRect = { left: rect.left, top: rect.top };

        } else if (e.touches.length === 1) {
            // Pan Start
            gestureRef.current.isPanning = true;
            gestureRef.current.isPinching = false;
            gestureRef.current.initialTouchX = e.touches[0].clientX;
            gestureRef.current.initialTouchY = e.touches[0].clientY;
            gestureRef.current.startX = currentTransform.x;
            gestureRef.current.startY = currentTransform.y;
        }
    };

    const handleTouchMove = (e: TouchEvent) => {
        if (e.cancelable) e.preventDefault();

        if (gestureRef.current.isPinching && e.touches.length === 2) {
            const dist = getDistance(e.touches);
            const mid = getMidpoint(e.touches);
            
            const scaleFactor = dist / gestureRef.current.startDist;
            const newScale = gestureRef.current.startScale * scaleFactor;
            
            const { startTransform, pivotX, pivotY, startRect } = gestureRef.current;
            
            const newX = (mid.x - pivotX * newScale) - (startRect.left - startTransform.x);
            const newY = (mid.y - pivotY * newScale) - (startRect.top - startTransform.y);
            
            setTransform({ scale: newScale, x: newX, y: newY });

        } else if (gestureRef.current.isPanning && e.touches.length === 1) {
            const dx = e.touches[0].clientX - gestureRef.current.initialTouchX;
            const dy = e.touches[0].clientY - gestureRef.current.initialTouchY;
            
            setTransform(prev => ({ 
                ...prev, 
                x: gestureRef.current.startX + dx, 
                y: gestureRef.current.startY + dy 
            }));
        }
    };

    const handleTouchEnd = (e: TouchEvent) => {
        // If fingers lifted but some remain, reset the gesture to avoid jumps
        if (e.touches.length > 0) {
            handleTouchStart(e);
            return;
        }

        const duration = Date.now() - gestureRef.current.startTime;
        const { scale, x, y } = transformRef.current;
        
        // 1. Pinch to close
        if (scale < 0.75) {
            onClose();
            return;
        }

        // 2. Swipe to close (only if scale is close to 1)
        if (scale <= 1.1) {
             const dist = Math.hypot(x, y);
             const velocity = dist / duration;
             if (dist > 200 || velocity > 0.8) {
                 onClose();
                 return;
             }
        }

        // Snap back bounds logic
        let targetScale = scale;
        let targetX = x;
        let targetY = y;

        if (scale < 1) targetScale = 1;
        if (scale > 5) targetScale = 5;

        // Center if scale is 1
        if (Math.abs(targetScale - 1) < 0.1) {
            targetScale = 1;
            targetX = 0;
            targetY = 0;
        }
        
        setTransform({ scale: targetScale, x: targetX, y: targetY });
        gestureRef.current.isPinching = false;
        gestureRef.current.isPanning = false;
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd);

    return () => {
        el.removeEventListener('touchstart', handleTouchStart);
        el.removeEventListener('touchmove', handleTouchMove);
        el.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onClose]); 

  const dragDistance = Math.hypot(transform.x, transform.y);
  const opacity = transform.scale <= 1.1 ? Math.max(0, 1 - dragDistance / 500) : 1;

  return (
    <div 
        className="fixed inset-0 z-[200] flex items-center justify-center animate-fade-in transition-colors duration-200"
        style={{ backgroundColor: `rgba(0, 0, 0, ${0.95 * opacity})` }}
        onClick={onClose}
    >
      <div 
        ref={containerRef}
        className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden touch-none" 
        onClick={e => e.stopPropagation()}
      >
        <img 
          ref={imgRef}
          src={image.url} 
          alt={image.prompt} 
          className="max-w-full max-h-full object-contain shadow-2xl transition-transform duration-75 ease-out origin-top-left" 
          style={{
              transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`
          }}
        />
        <div 
            className="absolute bottom-10 flex gap-4 pointer-events-auto transition-opacity duration-200 z-50"
            style={{ opacity: opacity }}
        >
            <button 
              onClick={onUpscale} 
              className="bg-[#D0FE18] hover:bg-[#bcf000] text-black px-6 py-3 rounded-full font-bold uppercase tracking-widest text-xs shadow-lg transition-transform active:scale-95"
            >
              Upscale
            </button>
            <button 
              onClick={onReuse} 
              className="bg-white hover:bg-gray-200 text-black px-6 py-3 rounded-full font-bold uppercase tracking-widest text-xs shadow-lg transition-transform active:scale-95"
            >
              Reuse
            </button>
             <button 
              onClick={onClose} 
              className="bg-neutral-800 hover:bg-neutral-700 text-white px-6 py-3 rounded-full font-bold uppercase tracking-widest text-xs shadow-lg transition-transform active:scale-95"
            >
              Close
            </button>
        </div>
      </div>
    </div>
  );
};

const UploadedImageViewer: React.FC<{
  image: UploadedImage;
  onClose: () => void;
  onDelete: () => void;
}> = ({ image, onClose, onDelete }) => {
    const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
    const transformRef = useRef(transform);
    const containerRef = useRef<HTMLDivElement>(null);
    const imgRef = useRef<HTMLImageElement>(null);

    useEffect(() => { transformRef.current = transform; }, [transform]);

    const gestureRef = useRef({
        startDist: 0,
        startScale: 1,
        startTransform: { x: 0, y: 0, scale: 1 },
        pivotX: 0,
        pivotY: 0,
        startRect: { left: 0, top: 0 },
        initialTouchX: 0,
        initialTouchY: 0,
        startX: 0,
        startY: 0,
        isPinching: false,
        isPanning: false,
        startTime: 0
    });

    const getDistance = (touches: TouchList) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    const getMidpoint = (touches: TouchList) => ({ x: (touches[0].clientX + touches[1].clientX) / 2, y: (touches[0].clientY + touches[1].clientY) / 2 });

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const handleTouchStart = (e: TouchEvent) => {
            gestureRef.current.startTime = Date.now();
            const currentTransform = transformRef.current;

            if (e.touches.length === 2 && imgRef.current) {
                const rect = imgRef.current.getBoundingClientRect();
                const mid = getMidpoint(e.touches);
                
                gestureRef.current.isPinching = true;
                gestureRef.current.isPanning = false;
                gestureRef.current.startDist = getDistance(e.touches);
                gestureRef.current.startScale = currentTransform.scale;
                gestureRef.current.startTransform = { ...currentTransform };
                gestureRef.current.pivotX = (mid.x - rect.left) / currentTransform.scale;
                gestureRef.current.pivotY = (mid.y - rect.top) / currentTransform.scale;
                gestureRef.current.startRect = { left: rect.left, top: rect.top };
            } else if (e.touches.length === 1) {
                gestureRef.current.isPanning = true;
                gestureRef.current.isPinching = false;
                gestureRef.current.initialTouchX = e.touches[0].clientX;
                gestureRef.current.initialTouchY = e.touches[0].clientY;
                gestureRef.current.startX = currentTransform.x;
                gestureRef.current.startY = currentTransform.y;
            }
        };

        const handleTouchMove = (e: TouchEvent) => {
            if (e.cancelable) e.preventDefault();

            if (gestureRef.current.isPinching && e.touches.length === 2) {
                const dist = getDistance(e.touches);
                const mid = getMidpoint(e.touches);
                
                const scaleFactor = dist / gestureRef.current.startDist;
                const newScale = gestureRef.current.startScale * scaleFactor;
                
                const { startTransform, pivotX, pivotY, startRect } = gestureRef.current;
                
                const newX = (mid.x - pivotX * newScale) - (startRect.left - startTransform.x);
                const newY = (mid.y - pivotY * newScale) - (startRect.top - startTransform.y);
                
                setTransform({ scale: newScale, x: newX, y: newY });
            } else if (gestureRef.current.isPanning && e.touches.length === 1) {
                const dx = e.touches[0].clientX - gestureRef.current.initialTouchX;
                const dy = e.touches[0].clientY - gestureRef.current.initialTouchY;
                setTransform(prev => ({ ...prev, x: gestureRef.current.startX + dx, y: gestureRef.current.startY + dy }));
            }
        };

        const handleTouchEnd = (e: TouchEvent) => {
            if (e.touches.length > 0) { handleTouchStart(e); return; }

            const duration = Date.now() - gestureRef.current.startTime;
            const { scale, x, y } = transformRef.current;
            
            if (scale < 0.75) { onClose(); return; }
            if (scale <= 1.1) {
                const dist = Math.hypot(x, y);
                const velocity = dist / duration;
                if (dist > 200 || velocity > 0.8) { onClose(); return; }
            }

            let targetScale = scale;
            let targetX = x;
            let targetY = y;
            if (scale < 1) targetScale = 1;
            if (scale > 5) targetScale = 5;
            if (Math.abs(targetScale - 1) < 0.1) { targetScale = 1; targetX = 0; targetY = 0; }
            setTransform({ scale: targetScale, x: targetX, y: targetY });
            gestureRef.current.isPinching = false;
            gestureRef.current.isPanning = false;
        };

        el.addEventListener('touchstart', handleTouchStart, { passive: false });
        el.addEventListener('touchmove', handleTouchMove, { passive: false });
        el.addEventListener('touchend', handleTouchEnd);

        return () => {
            el.removeEventListener('touchstart', handleTouchStart);
            el.removeEventListener('touchmove', handleTouchMove);
            el.removeEventListener('touchend', handleTouchEnd);
        };
    }, [onClose]);

    const dragDistance = Math.hypot(transform.x, transform.y);
    const opacity = transform.scale <= 1.1 ? Math.max(0, 1 - dragDistance / 500) : 1;

  return (
    <div 
        className="fixed inset-0 z-[200] flex items-center justify-center animate-fade-in transition-colors duration-200" 
        style={{ backgroundColor: `rgba(0, 0, 0, ${0.95 * opacity})` }}
        onClick={onClose}
    >
      <div 
        ref={containerRef}
        className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden touch-none" 
        onClick={e => e.stopPropagation()}
      >
        <img 
          ref={imgRef}
          src={image.previewUrl} 
          alt="Uploaded Asset" 
          className="max-w-full max-h-full object-contain shadow-2xl transition-transform duration-75 ease-out origin-top-left" 
          style={{
              transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`
          }}
        />
        <div 
            className="absolute bottom-10 flex gap-4 pointer-events-auto transition-opacity duration-200 z-50"
            style={{ opacity: opacity }}
        >
            <button 
              onClick={onDelete} 
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-full font-bold uppercase tracking-widest text-xs shadow-lg transition-transform active:scale-95"
            >
              Delete
            </button>
            <button 
              onClick={onClose} 
              className="bg-neutral-800 hover:bg-neutral-700 text-white px-6 py-3 rounded-full font-bold uppercase tracking-widest text-xs shadow-lg transition-transform active:scale-95"
            >
              Close
            </button>
        </div>
      </div>
    </div>
  );
};

const SwipeableThumbnail: React.FC<{
    image: UploadedImage;
    isDark: boolean;
    onClick: () => void;
    onDelete: () => void;
}> = ({ image, isDark, onClick, onDelete }) => {
    const [offsetY, setOffsetY] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const startY = useRef(0);
    const elementRef = useRef<HTMLDivElement>(null);

    const handleTouchStart = (e: React.TouchEvent) => {
        startY.current = e.touches[0].clientY;
        setIsDragging(true);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!isDragging) return;
        const currentY = e.touches[0].clientY;
        const deltaY = currentY - startY.current;
        
        // Only allow dragging upwards
        if (deltaY < 0) {
            setOffsetY(deltaY);
        }
    };

    const handleTouchEnd = () => {
        setIsDragging(false);
        if (offsetY < -50) {
            // Trigger delete
            onDelete();
        } else {
            // Snap back
            setOffsetY(0);
        }
    };

    const opacity = Math.max(0, 1 - Math.abs(offsetY) / 100);

    return (
        <div 
          ref={elementRef}
          className={`relative flex-shrink-0 w-14 h-14 md:w-16 md:h-16 group cursor-pointer border rounded-xl overflow-hidden transition-transform duration-100 ${isDark ? 'border-neutral-700' : 'border-gray-300'}`} 
          style={{ 
              transform: `translateY(${offsetY}px)`,
              opacity: opacity,
              touchAction: 'pan-x'
          }}
          onClick={onClick}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
            <img src={image.previewUrl} alt="Thumbnail" className="w-full h-full object-cover" />
            
            {/* Visual cue for deletion when dragging */}
            <div 
                className="absolute inset-0 bg-red-600 flex items-center justify-center transition-opacity pointer-events-none"
                style={{ opacity: Math.abs(offsetY) / 100 }}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </div>

            {/* Desktop Delete Button (visible on hover) */}
            <button 
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="hidden md:block absolute top-0.5 right-0.5 bg-black/50 hover:bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
        </div>
    );
};

// --- Main CreateSection Component ---

interface CreateSectionProps {
  config?: CreateConfig;
  uploadedImages: UploadedImage[];
  briefImages?: UploadedImage[]; // Hidden generated brief pages
  activeBrandBook?: BrandBook;
  onAddImages: (images: UploadedImage[]) => void;
  onRemoveImage: (id: string) => void;
  theme: Theme;
  activeFormatName?: string | null;
  // Format Logic Props
  formats: FormatPreset[];
  activeFormatId: string | null;
  onSelectFormat: (preset: FormatPreset) => void;
  onAddFormat: () => FormatPreset; // Returns new format so we can edit it immediately
  onUpdateFormat: (preset: FormatPreset) => void;
  onDeleteFormat: (id: string) => void;
  onSelectBrandBook: (id: string) => void; // New prop for restoring Brand Book
}

const CreateSection: React.FC<CreateSectionProps> = ({ 
    config, 
    uploadedImages,
    briefImages = [],
    activeBrandBook,
    onAddImages, 
    onRemoveImage,
    theme,
    activeFormatName,
    formats,
    activeFormatId,
    onSelectFormat,
    onAddFormat,
    onUpdateFormat,
    onDeleteFormat,
    onSelectBrandBook
}) => {
  // State
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState<ModelType>(ModelType.NANO_BANANA_PRO);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.PORTRAIT);
  const [resolution, setResolution] = useState<Resolution>(Resolution.R2K);
  
  // Voice Input State
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState('ru-RU'); // Default to Russian
  
  // Format Modal State
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [editingPreset, setEditingPreset] = useState<FormatPreset | null>(null);
  const [formatToDelete, setFormatToDelete] = useState<FormatPreset | null>(null);

  // Hidden System Prompt
  const [hiddenSystemPrompt, setHiddenSystemPrompt] = useState<string>('');
  
  // Camera & Source Menu State
  const [showCamera, setShowCamera] = useState(false);
  const [showSourceMenu, setShowSourceMenu] = useState(false);

  // Image List State (handles concurrency)
  const [images, setImages] = useState<GeneratedImage[]>([
    {
      id: 'default-test-1',
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1080&auto=format&fit=crop',
      prompt: 'System Default: Abstract Fluid Art (Test Image)',
      model: ModelType.NANO_BANANA_PRO,
      aspectRatio: AspectRatio.PORTRAIT,
      resolution: Resolution.R2K,
      status: 'success'
    }
  ]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  
  // View State
  const [galleryZoom, setGalleryZoom] = useState(window.innerWidth < 768 ? 2 : 4);
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  
  // New State for Uploaded Image Viewer
  const [selectedUploadedImage, setSelectedUploadedImage] = useState<UploadedImage | null>(null);

  // Ref to prevent double-firing in Strict Mode
  const hasAutoGenerated = useRef(false);

  // Derive Active Preset
  const activePreset = formats.find(f => f.id === activeFormatId);

  // Load Config
  useEffect(() => {
    if (config) {
        setHiddenSystemPrompt(String(config.systemPrompt || ''));

        // Apply generation defaults if specified
        if (config.defaultModel) setModel(config.defaultModel);
        if (config.defaultAspectRatio) setAspectRatio(config.defaultAspectRatio);
        if (config.defaultResolution) setResolution(config.defaultResolution);
    } else {
        // Reset if config is cleared
        setHiddenSystemPrompt('');
    }
  }, [config]);

  // Adjust Textarea Height (Max 4 lines approx)
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
        // Reset to auto to get correct scrollHeight
        el.style.height = 'auto'; 
        
        // Calculate dynamic height
        const maxHeight = 120; // Cap at ~4 lines
        let newHeight = el.scrollHeight;

        // CRITICAL FIX: If prompt is empty, clear inline height to rely on CSS rows=1
        // This ensures placeholder is perfectly aligned initially.
        if (prompt === '') {
             el.style.height = ''; 
             return;
        }

        newHeight = Math.min(newHeight, maxHeight);
        
        el.style.height = `${newHeight}px`;
        el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
    }
  }, [prompt]);

  // Close Source Menu on click outside
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
              setShowSourceMenu(false);
          }
      };

      if (showSourceMenu) {
          document.addEventListener('mousedown', handleClickOutside);
      }
      return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSourceMenu]);

  // Voice Input Logic
  const toggleVoiceInput = () => {
    if (isListening) return;

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = voiceLang; // Use selected language

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        
        recognition.onresult = (event: any) => {
            const transcript = event.results?.[0]?.[0]?.transcript;
            if (transcript) {
                setPrompt(prev => {
                    const spacer = prev && !prev.endsWith(' ') ? ' ' : '';
                    return String(prev + spacer + transcript);
                });
            }
        };

        recognition.onerror = (event: any) => {
            console.error("Speech recognition error", event);
            setIsListening(false);
        };

        recognition.start();
    } else {
        alert("Voice input is not supported in this browser.");
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file) {
          reject("No file provided");
          return;
      }
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        if (result && result.includes(',')) {
             const base64 = result.split(',')[1];
             resolve(base64);
        } else {
             resolve(""); 
        }
      };
      reader.onerror = error => reject(error);
    });
  };

  const urlToBase64 = async (url: string): Promise<{ data: string, mimeType: string } | null> => {
    try {
        if (url.startsWith('data:')) {
            const [header, data] = url.split(',');
            const mimeType = header.split(':')[1].split(';')[0];
            return { data, mimeType };
        }
        
        // Fetch external image (requires CORS support on the image server)
        const response = await fetch(url);
        const blob = await response.blob();
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64data = reader.result as string;
                const [header, data] = base64data.split(',');
                const mimeType = header.split(':')[1].split(';')[0];
                resolve({ data, mimeType });
            };
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        console.error("Failed to convert image to base64", e);
        return null;
    }
  };

  const handleUpscale = async (originalImage: GeneratedImage) => {
      // 1. Create a NEW placeholder image for the upscaled version
      const upscaleId = `upscale-${Date.now()}`;
      const newPrompt = `(Upscaled) ${originalImage.prompt}`;

      const upscalePlaceholder: GeneratedImage = {
          id: upscaleId,
          url: originalImage.url, // Use original as a temporary preview
          prompt: newPrompt,
          model: ModelType.NANO_BANANA_PRO,
          aspectRatio: originalImage.aspectRatio,
          resolution: Resolution.R4K,
          status: 'upscaling'
      };

      // 2. Add to list immediately (at the top)
      setImages(prev => [upscalePlaceholder, ...prev]);
      
      // Close the viewer of the original image (optional, but requested behavior implies background process)
      onClose();

      try {
          // 3. Get Base64 of Original Image
          const base64Image = await urlToBase64(originalImage.url);
          if (!base64Image) throw new Error("Could not process source image");

          // 4. Describe Original Image (Gemini 3 Flash)
          const description = await describeImage(base64Image.data, base64Image.mimeType);
          if (!description) throw new Error("Could not generate description");
          
          console.log("Upscale Description:", description);

          // 5. Generate New 4K Image (Nano Banana Pro)
          const promptForGen = `redo this image: ${description}`;
          
          const newImageUrl = await generateImageContent({
              prompt: promptForGen,
              model: ModelType.NANO_BANANA_PRO,
              aspectRatio: originalImage.aspectRatio, // Maintain original aspect ratio
              resolution: Resolution.R4K,     // Force 4K
              imageParts: [{
                  inlineData: {
                      data: base64Image.data,
                      mimeType: base64Image.mimeType
                  }
              }]
          });

          if (newImageUrl) {
              // 6. Update the UPSCALED image entry with the new URL and success status
              setImages(prev => prev.map(img => 
                  img.id === upscaleId 
                      ? { ...img, url: newImageUrl, status: 'success' } 
                      : img
              ));
          } else {
              throw new Error("Upscale generation failed");
          }

      } catch (e) {
          console.error("Upscale failed", e);
          // Mark the upscaled placeholder as error
          setImages(prev => prev.map(img => 
              img.id === upscaleId ? { ...img, status: 'error' } : img
          ));
      }
  };

  const handleReuse = async (image: GeneratedImage) => {
    // 1. Restore Parameters
    setPrompt(image.prompt);
    setModel(image.model as ModelType);
    setAspectRatio(image.aspectRatio);
    if (image.resolution) setResolution(image.resolution);

    // 2. Restore Format
    if (image.usedFormatId) {
        const preset = formats.find(f => f.id === image.usedFormatId);
        if (preset) onSelectFormat(preset);
    }

    // 3. Restore Brand Book
    if (image.usedBrandBookId) {
        onSelectBrandBook(image.usedBrandBookId);
    }

    // 4. Convert generated image to uploaded image
    try {
        const base64Data = await urlToBase64(image.url);
        if (base64Data) {
            // Decode base64 to byte string
            const byteString = atob(base64Data.data);
            const ab = new ArrayBuffer(byteString.length);
            const ia = new Uint8Array(ab);
            for (let i = 0; i < byteString.length; i++) {
                ia[i] = byteString.charCodeAt(i);
            }
            const blob = new Blob([ab], { type: base64Data.mimeType });
            const file = new File([blob], `reused_image_${Date.now()}.png`, { type: base64Data.mimeType });
            
            const newUploadedImage: UploadedImage = {
                id: `reused-${Date.now()}`,
                file: file,
                previewUrl: image.url
            };
            
            onAddImages([newUploadedImage]);
        }
    } catch (e) {
        console.error("Failed to reuse image as input", e);
    }

    onClose();
  };

  const onClose = () => setSelectedImage(null);

  const handleGenerate = async () => {
    const currentPrompt = String(prompt).trim();
    // CRITICAL FIX: Put uploaded images LAST so they are treated as the primary subjects by the model.
    // Briefs are context (first), Assets are subjects (last).
    const orderedImages = [...briefImages, ...uploadedImages];
    
    // Allow generation if we have a hidden prompt + images, even if user prompt is empty
    if (!currentPrompt && !hiddenSystemPrompt && orderedImages.length === 0) return;

    const currentId = Date.now().toString();

    // 1. Set Loading State IMMEDIATELY
    const newPlaceholder: GeneratedImage = {
        id: currentId,
        url: '',
        prompt: currentPrompt || (hiddenSystemPrompt ? 'Brief Generation...' : 'Image Reference Input'),
        model: model,
        aspectRatio: aspectRatio,
        resolution: resolution, // Store resolution
        usedFormatId: activeFormatId || undefined, // Store format
        usedBrandBookId: activeBrandBook?.id, // Store brand book
        status: 'loading'
    };

    setImages(prev => [newPlaceholder, ...prev]);

    try {
        // 2. Process Images in parallel (Visible + Briefs)
        const imageParts = await Promise.all(orderedImages.map(async (img) => {
            try {
                const b64 = await fileToBase64(img.file);
                return {
                    inlineData: {
                        data: b64,
                        mimeType: img.file.type || 'image/png'
                    }
                };
            } catch (e) {
                console.warn(`Failed to process image ${img.id}`, e);
                return null;
            }
        }));

        const validImageParts = imageParts.filter(p => p !== null) as { inlineData: { data: string; mimeType: string } }[];

        let finalPrompt = hiddenSystemPrompt 
            ? `${hiddenSystemPrompt} \n\n ${currentPrompt}` 
            : currentPrompt;
        
        // CRITICAL FIX: Explicitly instruct model about the uploaded images
        if (uploadedImages.length > 0) {
            finalPrompt += `\n\n[INSTRUCTION] The last ${uploadedImages.length} image(s) provided in the input are Visual Assets (Reference Subjects). You MUST use these assets visually in the final generation. The earlier images (if any) are just style/brief context.`;
        }

        const safePrompt = finalPrompt || " "; 

        const currentSettings = {
            prompt: String(safePrompt),
            model: model,
            aspectRatio: aspectRatio,
            resolution: resolution,
            imageParts: validImageParts
        };

        // 3. API Call
        const imageUrl = await generateImageContent(currentSettings);

        // 4. Update State based on result
        if (imageUrl) {
            setImages(prev => prev.map(img => 
                img.id === currentId 
                    ? { ...img, url: String(imageUrl), status: 'success' } 
                    : img
            ));
        } else {
            throw new Error("Generation returned no URL");
        }
    } catch (e) {
        console.error("Generation failed:", e);
        setImages(prev => prev.map(img => 
            img.id === currentId 
                ? { ...img, status: 'error' } 
                : img
        ));
    }
  };

  const handleCameraCapture = (file: File) => {
      const newImage: UploadedImage = {
          id: `cam-${Date.now()}`,
          file: file,
          previewUrl: URL.createObjectURL(file)
      };
      onAddImages([newImage]);
  };

  useEffect(() => {
    if (!hasAutoGenerated.current) {
        if (prompt.trim() || uploadedImages.length > 0) {
           handleGenerate();
        }
        hasAutoGenerated.current = true;
    }
  }, []);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
       e.preventDefault();
       const delta = e.deltaY > 0 ? -1 : 1;
       setGalleryZoom(prev => Math.min(Math.max(1, prev + delta), 8));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        const newFiles = Array.from(e.target.files) as File[];
        const newUploadedImages = newFiles.map(file => ({
            id: Math.random().toString(36).substring(7),
            file,
            previewUrl: URL.createObjectURL(file)
        }));

        onAddImages(newUploadedImages);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
    setShowSourceMenu(false); // Close menu after selection
  };

  // Format Modal Handlers
  const openFormatModal = () => setShowFormatModal(true);
  const closeFormatModal = () => setShowFormatModal(false);

  const handleAddNewFormat = () => {
    const newFormat = onAddFormat();
    setEditingPreset(newFormat);
  };

  const handleApplySettings = () => {
      if (editingPreset) {
          onUpdateFormat(editingPreset);
          setEditingPreset(null);
      }
  };

  const confirmDeleteFormat = () => {
      if (formatToDelete) {
          onDeleteFormat(formatToDelete.id);
          setFormatToDelete(null);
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
  };

  const isDark = theme === 'dark';

  return (
    <div className={`relative h-full w-full overflow-hidden flex flex-col transition-colors ${isDark ? 'bg-black' : 'bg-white'}`}>
      
      {/* Top Right: Zoom Control */}
      <div className={`absolute top-4 right-4 z-30 flex flex-col items-center justify-center p-2 rounded-2xl border shadow-xl transition-all backdrop-blur-md ${isDark ? 'bg-black/60 border-neutral-800' : 'bg-white/60 border-gray-300'} h-48 w-8`}>
          <div className="h-full flex items-center justify-center">
               <input 
                 type="range" 
                 min="1" 
                 max="6" 
                 step="1"
                 value={7 - galleryZoom} 
                 onChange={(e) => setGalleryZoom(7 - parseInt(e.target.value))}
                 className={`w-32 h-1.5 rounded-lg appearance-none cursor-pointer -rotate-90 transition-all ${isDark ? 'bg-neutral-800 accent-white' : 'bg-gray-300 accent-black'}`}
               />
          </div>
      </div>

      {/* Gallery Area */}
      <div 
        className="flex-grow overflow-y-auto p-4 md:p-8 pb-80" 
        onWheel={handleWheel}
      >
        <div 
           className="grid gap-4 transition-all duration-300 ease-out items-start"
           style={{ 
             gridTemplateColumns: `repeat(${galleryZoom}, minmax(0, 1fr))`
           }}
        >
          {images.map((img) => {
            const safePrompt = String(img.prompt);
            const isUpscaling = img.status === 'upscaling';
            
            if (img.status === 'loading') {
                return (
                    <div key={img.id} className={`relative aspect-[3/4] border rounded-lg flex flex-col items-center justify-center p-4 ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-gray-100 border-gray-200'}`}>
                        <div className={`w-8 h-8 border-2 border-t-transparent rounded-full animate-spin mb-4 ${isDark ? 'border-white' : 'border-black'}`}></div>
                        <p className={`text-[10px] text-center animate-pulse line-clamp-2 ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{safePrompt}</p>
                    </div>
                );
            }

            if (img.status === 'error') {
                 return (
                    <div key={img.id} className="relative aspect-[3/4] bg-red-900/10 border border-red-900/30 rounded-lg flex flex-col items-center justify-center p-4 text-red-400">
                        <span className="text-2xl mb-2 opacity-50">⚠</span>
                        <p className="text-xs text-center font-bold">Generation Failed</p>
                        <p className="text-[9px] text-red-500/50 text-center mt-2 line-clamp-2 uppercase tracking-tighter">{safePrompt}</p>
                    </div>
                 );
            }

            return (
                <div 
                key={img.id} 
                className={`relative group rounded-lg overflow-hidden border cursor-zoom-in shadow-lg hover:shadow-2xl transition-all duration-500 ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-gray-200'} ${isUpscaling ? 'ring-2 ring-lime-400 animate-pulse' : ''}`}
                onClick={() => setSelectedImage(img)}
                >
                <img src={img.url} alt={safePrompt} className={`w-full h-auto block transition-opacity ${isUpscaling ? 'opacity-50' : 'opacity-100'}`} loading="lazy" />
                
                {isUpscaling && (
                    <div className="absolute inset-0 flex items-center justify-center z-10">
                        <div className="bg-black/80 px-4 py-2 rounded-full border border-lime-500/50 flex items-center gap-2">
                            <div className="w-2 h-2 bg-lime-400 rounded-full animate-ping"></div>
                            <span className="text-[10px] font-bold text-lime-400 uppercase tracking-widest">Upscaling...</span>
                        </div>
                    </div>
                )}

                <div className={`absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3 ${isUpscaling ? 'hidden' : ''}`}>
                    <div className="self-end">
                        <span className="bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded backdrop-blur-md border border-white/10 font-bold uppercase tracking-widest">
                        {img.aspectRatio}
                        </span>
                    </div>
                    <div className="flex justify-between items-end gap-2">
                        <p className="text-[11px] text-white line-clamp-3 drop-shadow-md flex-grow font-medium leading-tight">{safePrompt}</p>
                        <a 
                        href={img.url} 
                        download={`generated_${img.id}.png`} 
                        className="bg-white text-black text-[10px] p-2 rounded-full hover:bg-gray-200 transition-all flex-shrink-0 shadow-lg active:scale-90 transform"
                        onClick={(e) => e.stopPropagation()}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        </a>
                    </div>
                </div>
                </div>
            );
          })}

          {images.length === 0 && (
             <div className="col-span-full h-[60vh] flex flex-col items-center justify-center animate-fade-in">
                <div className={`text-6xl md:text-7xl mb-6 opacity-10 select-none ${isDark ? 'text-white' : 'text-black'}`}>❖</div>
                <p className={`font-condensed tracking-[0.4em] text-[10px] md:text-xs text-center px-4 uppercase font-bold opacity-30 ${isDark ? 'text-white' : 'text-black'}`}>Beauty Space Studio • Infinite Creation</p>
             </div>
          )}
        </div>
      </div>

      {/* Control Island - Adjusted position to avoid bottom nav overlap */}
      <div className="absolute bottom-[130px] md:bottom-36 left-1/2 -translate-x-1/2 z-20 w-[94%] md:w-auto max-w-5xl flex flex-col items-center gap-4">
        
        {/* Uploaded Images Stream */}
        {(uploadedImages.length > 0 || activeBrandBook) && (
            <div className="w-full flex gap-3 justify-start md:justify-center overflow-x-auto pb-4 scrollbar-hide px-2">
                {/* Active Brand Book Square */}
                {activeBrandBook && (
                    <div className={`flex-shrink-0 w-14 h-14 md:w-16 md:h-16 border rounded-xl flex items-center justify-center shadow-2xl transition-all ${isDark ? 'bg-neutral-800 border-lime-400/50 text-lime-400' : 'bg-gray-100 border-lime-500/50 text-lime-600'}`}>
                        {renderIcon(activeBrandBook.icon || 'book')}
                    </div>
                )}

                {uploadedImages.map((img) => (
                    <SwipeableThumbnail 
                        key={img.id}
                        image={img}
                        isDark={isDark}
                        onClick={() => setSelectedUploadedImage(img)}
                        onDelete={() => onRemoveImage(img.id)}
                    />
                ))}
            </div>
        )}

        {/* The Main Input Bar */}
        <div className={`relative backdrop-blur-xl border rounded-[24px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.8)] p-2 md:p-1.5 flex flex-col md:flex-row items-stretch md:items-center gap-3 w-full transition-all ${isDark ? 'bg-neutral-900/90 border-white/5' : 'bg-white/90 border-gray-200 shadow-xl'}`}>
          
          <div className="flex flex-1 items-center min-w-0">
             
             {/* Upload Trigger / Source Menu */}
             <div className="relative">
                <button 
                    onClick={() => setShowSourceMenu(!showSourceMenu)}
                    className={`p-3 md:p-2.5 rounded-full flex-shrink-0 transition-all ${isDark ? 'text-neutral-500 hover:text-white hover:bg-white/5' : 'text-gray-400 hover:text-black hover:bg-black/5'} ${showSourceMenu ? 'bg-white/10 text-white' : ''}`}
                    title="Add Images or Take Photo"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                </button>

                {/* Source Selection Menu */}
                {showSourceMenu && (
                    <div 
                        ref={menuRef}
                        className={`absolute bottom-full left-0 mb-4 w-48 rounded-xl border shadow-2xl overflow-hidden animate-fade-in origin-bottom-left z-50 ${isDark ? 'bg-neutral-900 border-neutral-700' : 'bg-white border-gray-200'}`}
                    >
                        <button 
                            onClick={() => { setShowCamera(true); setShowSourceMenu(false); }}
                            className={`w-full text-left px-4 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-3 transition-colors ${isDark ? 'text-white hover:bg-neutral-800' : 'text-black hover:bg-gray-100'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                            Take Photo
                        </button>
                        <div className={`h-px w-full ${isDark ? 'bg-neutral-800' : 'bg-gray-200'}`}></div>
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className={`w-full text-left px-4 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-3 transition-colors ${isDark ? 'text-white hover:bg-neutral-800' : 'text-black hover:bg-gray-100'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                            Upload Image
                        </button>
                    </div>
                )}
            </div>

            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                multiple 
                accept="image/*" 
                onChange={handleFileSelect}
            />

            {/* Smart Prompt Textarea */}
            <div className="relative flex-grow flex items-center min-w-0">
                <textarea
                    ref={textareaRef}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe your vision..."
                    rows={1}
                    className={`bg-transparent px-4 py-3 md:py-2.5 w-full pr-24 focus:outline-none text-[14px] md:text-[15px] font-medium leading-normal scrollbar-hide resize-none ${isDark ? 'text-white placeholder-neutral-600' : 'text-black placeholder-gray-400'}`}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleGenerate();
                        }
                    }}
                />
                
                {/* Voice Input Button & Language Toggle */}
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                    {/* Language Switcher */}
                    <button 
                       onClick={(e) => { 
                           e.stopPropagation(); 
                           e.currentTarget.blur(); 
                           setVoiceLang(prev => prev === 'ru-RU' ? 'en-US' : 'ru-RU'); 
                       }}
                       className={`text-[9px] font-black uppercase tracking-wider py-1 px-2 rounded transition-all duration-300 focus:outline-none focus:ring-0 ${isDark ? 'text-neutral-500 hover:text-white hover:bg-white/10 active:bg-white/20' : 'text-gray-400 hover:text-black hover:bg-black/10 active:bg-black/20'}`}
                       title={`Current Language: ${voiceLang === 'ru-RU' ? 'Russian' : 'English'}`}
                    >
                        {voiceLang === 'ru-RU' ? 'RU' : 'EN'}
                    </button>
                    
                    {/* Separator */}
                    <div className={`w-px h-3 ${isDark ? 'bg-neutral-800' : 'bg-gray-300'}`}></div>

                    <button
                        onClick={toggleVoiceInput}
                        className={`p-2.5 rounded-full transition-all duration-500 ${isListening ? 'bg-red-600 text-white animate-pulse shadow-lg scale-110' : (isDark ? 'text-neutral-600 hover:text-white hover:bg-white/5' : 'text-gray-400 hover:text-black hover:bg-black/5')}`}
                        title="Voice Recognition"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                            <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                            <line x1="12" y1="19" x2="12" y2="23"></line>
                            <line x1="8" y1="23" x2="16" y2="23"></line>
                        </svg>
                    </button>
                </div>
            </div>
          </div>

          <div className={`hidden md:block w-px h-10 mx-1 flex-shrink-0 ${isDark ? 'bg-white/10' : 'bg-black/10'}`}></div>

          {/* Quick Config Row */}
          <div className="flex w-full md:w-auto gap-2 items-center justify-between md:justify-start pb-1 md:pb-0 px-2 md:px-0">
             
             {/* Settings Group (Scrollable on mobile if needed) */}
             <div className="flex items-center gap-2 overflow-x-auto md:overflow-visible scrollbar-hide flex-1 md:flex-none min-w-0">
                
                {/* Format Selection Button */}
                {activePreset ? (
                    <div className={`flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full border transition-all flex-shrink-0 max-w-[160px] ${isDark ? 'bg-neutral-900 border-green-500/30' : 'bg-white border-green-500/30'}`}>
                        <span 
                            onClick={openFormatModal}
                            className={`text-[10px] md:text-[11px] font-bold uppercase tracking-widest cursor-pointer whitespace-nowrap truncate ${isDark ? 'text-green-400 hover:text-green-300' : 'text-green-700 hover:text-green-800'}`}
                        >
                            {activePreset.name}
                        </span>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onSelectFormat(activePreset); 
                            }}
                            className={`p-1 rounded-full transition-colors flex-shrink-0 ${isDark ? 'hover:bg-green-500/20 text-green-400' : 'hover:bg-green-100 text-green-700'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={openFormatModal}
                        className={`flex-shrink-0 font-bold py-2 px-4 rounded-full text-[10px] md:text-[11px] uppercase tracking-widest transition-all border ${isDark ? 'bg-neutral-800/50 hover:bg-neutral-800 text-neutral-300 border-white/5' : 'bg-gray-100 hover:bg-gray-200 text-gray-600 border-gray-200'}`}
                    >
                        FORMATS
                    </button>
                )}

                {/* Aspect Ratio - Compact */}
                <select 
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                  className={`appearance-none text-[10px] md:text-[11px] font-bold py-2 px-3 rounded-full cursor-pointer focus:outline-none transition-all uppercase tracking-widest border text-center ${isDark ? 'bg-neutral-800/50 text-neutral-300 hover:bg-white/5 border-white/5' : 'bg-gray-100 text-gray-600 hover:bg-black/5 border-gray-200'}`}
                >
                  {Object.values(AspectRatio).map((ratio) => (
                    <option key={ratio} value={ratio}>{ratio}</option>
                  ))}
                </select>

                {/* Resolution - Compact */}
                <select 
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as Resolution)}
                  className={`appearance-none text-[10px] md:text-[11px] font-bold py-2 px-3 rounded-full cursor-pointer focus:outline-none transition-all uppercase tracking-widest border text-center ${isDark ? 'bg-neutral-800/50 text-neutral-300 hover:bg-white/5 border-white/5' : 'bg-gray-100 text-gray-600 hover:bg-black/5 border-gray-200'}`}
                >
                  {Object.values(Resolution).map((res) => (
                    <option key={res} value={res}>{res}</option>
                  ))}
                </select>
             </div>

             {/* Mobile Go Button - Bright & Fixed */}
             <button 
              type="button"
              onClick={handleGenerate}
              disabled={(!String(prompt).trim() && !hiddenSystemPrompt) && uploadedImages.length === 0}
              className={`md:hidden flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all disabled:opacity-50 disabled:scale-95 active:scale-90 transform shadow-lg bg-[#D0FE18] text-black z-10`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </button>
          </div>

          {/* Desktop Generate Button - Bright */}
          <button 
            onClick={handleGenerate}
            disabled={(!String(prompt).trim() && !hiddenSystemPrompt) && uploadedImages.length === 0}
            className={`hidden md:block font-black py-3 px-6 rounded-[18px] text-[12px] uppercase tracking-[0.2em] transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transform shadow-lg h-[48px] bg-[#D0FE18] text-black hover:bg-[#bcf000]`}
          >
            Generate
          </button>
        </div>
      </div>

      {/* Camera Modal */}
      {showCamera && (
          <CameraModal 
            onClose={() => setShowCamera(false)} 
            onCapture={(file) => handleCameraCapture(file)} 
          />
      )}

      {/* Lightbox / Modal for Generated Images */}
      {selectedImage && (
        <ImageViewer 
          image={selectedImage} 
          onClose={() => setSelectedImage(null)}
          onUpscale={() => handleUpscale(selectedImage)} 
          onReuse={() => handleReuse(selectedImage)}
        />
      )}

      {/* Lightbox / Modal for Uploaded Images (With Delete) */}
      {selectedUploadedImage && (
        <UploadedImageViewer 
            image={selectedUploadedImage}
            onClose={() => setSelectedUploadedImage(null)}
            onDelete={() => {
                onRemoveImage(selectedUploadedImage.id);
                setSelectedUploadedImage(null);
            }}
        />
      )}

      {/* --- FORMAT LIBRARY MODAL --- */}
      {showFormatModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
              <div className={`w-full max-w-4xl h-[80vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${isDark ? 'bg-black/50 border-white/10' : 'bg-white border-gray-200'}`}>
                  {/* Header */}
                  <div className={`flex justify-between items-center p-6 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                      <div>
                          <h2 className={`text-xl font-condensed font-bold tracking-widest ${isDark ? 'text-white' : 'text-black'}`}>FORMAT LIBRARY</h2>
                          <p className={`text-xs mt-1 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>Select a preset to auto-configure generation.</p>
                      </div>
                      <button onClick={closeFormatModal} className={`p-2 rounded-full ${isDark ? 'hover:bg-white/10 text-white' : 'hover:bg-black/10 text-black'}`}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      </button>
                  </div>
                  
                  {/* Content */}
                  <div className="flex-grow overflow-y-auto p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {formats.map((preset) => {
                            const isActive = activeFormatId === preset.id;
                            return (
                                <div 
                                    key={preset.id}
                                    onClick={() => {
                                        onSelectFormat(preset);
                                        closeFormatModal();
                                    }}
                                    className={`group relative h-40 border rounded-2xl overflow-hidden cursor-pointer transition-all shadow-lg hover:-translate-y-1 
                                        ${isDark 
                                            ? `bg-neutral-900 ${isActive ? 'border-lime-400 ring-1 ring-lime-400/50' : 'border-neutral-800 hover:border-white/30'}` 
                                            : `bg-gray-50 ${isActive ? 'border-black ring-1 ring-black/10' : 'border-gray-200 hover:border-black/30'}`
                                        }`}
                                >
                                    <div className={`absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] ${isDark ? 'from-neutral-700 via-neutral-900 to-black' : 'from-gray-300 via-gray-100 to-white'}`}></div>
                                    
                                    {isActive && (
                                        <div className="absolute top-0 right-0 p-2 z-10">
                                            <div className="w-2 h-2 rounded-full bg-lime-400 shadow-[0_0_10px_#84cc16]"></div>
                                        </div>
                                    )}

                                    <div className="absolute inset-0 p-5 flex flex-col justify-between z-10">
                                        <div>
                                            <h3 className={`text-lg font-bold truncate pr-16 ${isActive ? (isDark ? 'text-lime-400' : 'text-black') : (isDark ? 'text-white' : 'text-gray-800')}`}>{preset.name}</h3>
                                            <p className={`text-[10px] uppercase tracking-wider mt-1 ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>
                                                {preset.config.defaultAspectRatio || 'Auto'} • {preset.config.defaultModel === ModelType.NANO_BANANA_PRO ? 'PRO' : 'FAST'}
                                            </p>
                                        </div>
                                        <p className={`text-[10px] line-clamp-2 leading-relaxed opacity-60 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>
                                            {preset.description}
                                        </p>
                                    </div>
                                    
                                    {/* Delete Button */}
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); setFormatToDelete(preset); }}
                                        className={`absolute top-3 right-12 p-2 rounded-full backdrop-blur-md transition-all z-20 shadow-sm ${isDark ? 'bg-black/50 hover:bg-red-500 text-neutral-400 hover:text-white' : 'bg-white/50 hover:bg-red-500 text-gray-500 hover:text-white'}`}
                                        title="Delete Format"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                                    </button>

                                    {/* Settings Button */}
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); setEditingPreset(preset); }}
                                        className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all z-20 shadow-sm ${isDark ? 'bg-black/50 hover:bg-white text-neutral-400 hover:text-black' : 'bg-white/50 hover:bg-black text-gray-500 hover:text-white'}`}
                                        title="Settings"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                                    </button>
                                </div>
                            )
                        })}

                        {/* Add Another Format Card */}
                        <div 
                            onClick={handleAddNewFormat}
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
          </div>
      )}

      {/* Delete Confirmation Modal */}
      {formatToDelete && (
            <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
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
                            onClick={confirmDeleteFormat}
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

export default CreateSection;