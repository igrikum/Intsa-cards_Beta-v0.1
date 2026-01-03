import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Theme, NodeType, NodeItem, Edge, NodeData } from '../types';
import { runLLMNode } from '../services/geminiService';

interface NodeOrchestratorSectionProps {
  theme: Theme;
}

const NodeOrchestratorSection: React.FC<NodeOrchestratorSectionProps> = ({ theme }) => {
  const isDark = theme === 'dark';
  
  // Canvas State
  const [nodes, setNodes] = useState<NodeItem[]>([
    { id: '1', type: 'INPUT', x: 100, y: 100, data: { label: 'Input Text', value: '' } },
    { id: '2', type: 'LLM', x: 500, y: 100, data: { label: 'Summarizer', systemPrompt: 'Summarize the following text briefly:', model: 'gemini-3-pro-preview' } },
    { id: '3', type: 'OUTPUT', x: 900, y: 100, data: { label: 'Result', value: '' } }
  ]);
  
  const [edges, setEdges] = useState<Edge[]>([
    { id: 'e1-2', source: '1', target: '2' },
    { id: 'e2-3', source: '2', target: '3' }
  ]);

  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [connectingNodeId, setConnectingNodeId] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Handlers ---

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const zoomSensitivity = 0.001;
        const newScale = Math.min(Math.max(0.1, transform.k - e.deltaY * zoomSensitivity), 5);
        setTransform(prev => ({ ...prev, k: newScale }));
    } else {
        setTransform(prev => ({ ...prev, x: prev.x - e.deltaX, y: prev.y - e.deltaY }));
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    // Middle click or Space+Click for Pan
    if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
        setIsPanning(true);
        e.preventDefault();
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        // Calculate logical mouse position in canvas coordinates
        const x = (e.clientX - rect.left - transform.x) / transform.k;
        const y = (e.clientY - rect.top - transform.y) / transform.k;
        setMousePos({ x, y });
    }

    if (isPanning) {
        setTransform(prev => ({ ...prev, x: prev.x + e.movementX, y: prev.y + e.movementY }));
    } else if (draggingNodeId) {
        setNodes(prev => prev.map(n => 
            n.id === draggingNodeId 
                ? { ...n, x: n.x + e.movementX / transform.k, y: n.y + e.movementY / transform.k } 
                : n
        ));
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggingNodeId(null);
    if (connectingNodeId) {
        // Find if we dropped on a valid target
        // (Logic handled in Node component mouseUp but reset here just in case)
        setConnectingNodeId(null);
    }
  };

  const addNode = (type: NodeType) => {
    const id = `node-${Date.now()}`;
    const x = (-transform.x + 100) / transform.k;
    const y = (-transform.y + 100 + nodes.length * 50) / transform.k;
    
    let data: NodeData = { label: 'New Node' };
    if (type === 'INPUT') data = { label: 'Input', value: '' };
    if (type === 'LLM') data = { label: 'Processor', systemPrompt: '', model: 'gemini-3-pro-preview' };
    if (type === 'OUTPUT') data = { label: 'Output', value: '' };

    setNodes(prev => [...prev, { id, type, x, y, data }]);
  };

  const updateNodeData = (id: string, updates: Partial<NodeData>) => {
      setNodes(prev => prev.map(n => n.id === id ? { ...n, data: { ...n.data, ...updates } } : n));
  };

  const deleteNode = (id: string) => {
      setNodes(prev => prev.filter(n => n.id !== id));
      setEdges(prev => prev.filter(e => e.source !== id && e.target !== id));
  };

  const handleConnect = (sourceId: string, targetId: string) => {
      if (sourceId === targetId) return;
      // Prevent duplicates
      if (edges.some(e => e.source === sourceId && e.target === targetId)) return;
      setEdges(prev => [...prev, { id: `e-${Date.now()}`, source: sourceId, target: targetId }]);
  };

  const deleteEdge = (id: string) => {
      setEdges(prev => prev.filter(e => e.id !== id));
  };

  // --- Execution Logic ---
  const runFlow = async () => {
      // Simple execution: Find inputs, propagate changes
      // 1. Identify processing order (Topological sort simplified)
      const executionQueue: NodeItem[] = [];
      const visited = new Set<string>();
      
      // Start with inputs
      const inputs = nodes.filter(n => n.type === 'INPUT');
      
      // In a real graph we'd do a full traversal. 
      // Here we'll just iterate LLMs that are connected to updated inputs.
      
      // For this demo: Run all LLMs in sequence of connections
      // Find LLMs connected to Inputs
      const llms = nodes.filter(n => n.type === 'LLM');
      
      for (const llm of llms) {
          updateNodeData(llm.id, { status: 'running' });
          
          // Find inputs to this LLM
          const incomingEdges = edges.filter(e => e.target === llm.id);
          let combinedInput = "";
          
          incomingEdges.forEach(e => {
              const sourceNode = nodes.find(n => n.id === e.source);
              if (sourceNode?.data.value) {
                  combinedInput += sourceNode.data.value + "\n\n";
              }
          });

          if (!combinedInput.trim()) {
              updateNodeData(llm.id, { status: 'error', value: 'No input provided.' });
              continue;
          }

          const prompt = `${llm.data.systemPrompt || ''}\n\nUser Input:\n${combinedInput}`;
          
          try {
              const result = await runLLMNode(prompt, {
                  temperature: 0.7,
                  topP: 0.95,
                  maxTokens: 1024,
                  model: llm.data.model || 'gemini-3-pro-preview'
              });
              
              updateNodeData(llm.id, { status: 'success', value: result });
              
              // Propagate to outputs
              const outgoingEdges = edges.filter(e => e.source === llm.id);
              outgoingEdges.forEach(e => {
                  const targetNode = nodes.find(n => n.id === e.target);
                  if (targetNode?.type === 'OUTPUT') {
                      updateNodeData(targetNode.id, { value: result });
                  }
              });

          } catch (e) {
              updateNodeData(llm.id, { status: 'error', value: 'Execution Failed' });
          }
      }
  };

  return (
    <div className={`relative w-full h-full overflow-hidden ${isDark ? 'bg-[#0a0a0a]' : 'bg-gray-50'}`}>
        
        {/* Toolbar */}
        <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
            <div className={`p-2 rounded-xl border shadow-lg flex flex-col gap-2 ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-gray-200'}`}>
                <button onClick={() => addNode('INPUT')} className="p-2 hover:bg-lime-400/20 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div> Input
                </button>
                <button onClick={() => addNode('LLM')} className="p-2 hover:bg-lime-400/20 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors">
                    <div className="w-3 h-3 rounded-full bg-purple-500"></div> LLM Processor
                </button>
                <button onClick={() => addNode('OUTPUT')} className="p-2 hover:bg-lime-400/20 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div> Display
                </button>
            </div>

            <button 
                onClick={runFlow}
                className="bg-[#D0FE18] hover:bg-[#bcf000] text-black font-black py-3 px-4 rounded-xl text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M5 3l14 9-14 9V3z"/></svg>
                RUN FLOW
            </button>
        </div>

        {/* Canvas Area */}
        <div 
            ref={containerRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
        >
            {/* Infinite Grid Background */}
            <div 
                className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                    backgroundSize: `${20 * transform.k}px ${20 * transform.k}px`,
                    backgroundPosition: `${transform.x}px ${transform.y}px`,
                    backgroundImage: `radial-gradient(${isDark ? '#555' : '#ccc'} 1px, transparent 1px)`
                }}
            />

            {/* Transform Layer */}
            <div 
                style={{ 
                    transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
                    transformOrigin: '0 0',
                    width: '100%',
                    height: '100%',
                    position: 'absolute',
                    top: 0,
                    left: 0
                }}
            >
                {/* Connections Layer (SVG) */}
                <svg className="absolute top-0 left-0 overflow-visible w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
                    {edges.map(edge => {
                        const source = nodes.find(n => n.id === edge.source);
                        const target = nodes.find(n => n.id === edge.target);
                        if (!source || !target) return null;
                        
                        // Calculate positions (Assuming node width ~200, handles at sides)
                        const sx = source.x + 250; // Width approx
                        const sy = source.y + 40; // Header height approx center
                        const tx = target.x; 
                        const ty = target.y + 40;

                        const path = `M ${sx} ${sy} C ${sx + 50} ${sy}, ${tx - 50} ${ty}, ${tx} ${ty}`;

                        return (
                            <g key={edge.id}>
                                <path d={path} stroke={isDark ? '#333' : '#ccc'} strokeWidth="4" fill="none" />
                                <path d={path} stroke={isDark ? '#666' : '#999'} strokeWidth="2" fill="none" />
                                {/* Delete Handle on Click (simplified) */}
                                <circle 
                                    cx={(sx+tx)/2} cy={(sy+ty)/2} r="5" 
                                    fill="red" 
                                    className="cursor-pointer pointer-events-auto opacity-0 hover:opacity-100 transition-opacity"
                                    onClick={() => deleteEdge(edge.id)}
                                />
                            </g>
                        );
                    })}
                    
                    {/* Active Connection Line */}
                    {connectingNodeId && (
                        <path 
                            d={`M ${nodes.find(n => n.id === connectingNodeId)!.x + 250} ${nodes.find(n => n.id === connectingNodeId)!.y + 40} L ${mousePos.x} ${mousePos.y}`}
                            stroke="#D0FE18" 
                            strokeWidth="2" 
                            strokeDasharray="5,5" 
                            fill="none" 
                        />
                    )}
                </svg>

                {/* Nodes Layer */}
                {nodes.map(node => (
                    <div
                        key={node.id}
                        className={`absolute w-[250px] rounded-2xl border shadow-xl flex flex-col overflow-hidden transition-shadow duration-200 ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-gray-200'}`}
                        style={{ 
                            left: node.x, 
                            top: node.y,
                            zIndex: 10
                        }}
                    >
                        {/* Input Handle */}
                        {node.type !== 'INPUT' && (
                            <div 
                                className="absolute left-[-8px] top-[40px] w-4 h-4 rounded-full bg-blue-500 border-2 border-white cursor-crosshair hover:scale-125 transition-transform z-50"
                                onMouseUp={() => {
                                    if (connectingNodeId) {
                                        handleConnect(connectingNodeId, node.id);
                                        setConnectingNodeId(null);
                                    }
                                }}
                            />
                        )}

                        {/* Output Handle */}
                        {node.type !== 'OUTPUT' && (
                            <div 
                                className="absolute right-[-8px] top-[40px] w-4 h-4 rounded-full bg-green-500 border-2 border-white cursor-crosshair hover:scale-125 transition-transform z-50"
                                onMouseDown={(e) => {
                                    e.stopPropagation();
                                    setConnectingNodeId(node.id);
                                }}
                            />
                        )}

                        {/* Header */}
                        <div 
                            className={`p-3 border-b flex justify-between items-center cursor-move select-none ${isDark ? 'bg-neutral-800 border-neutral-700' : 'bg-gray-100 border-gray-200'}`}
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                setDraggingNodeId(node.id);
                            }}
                        >
                            <span className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-white' : 'text-black'}`}>{node.type}</span>
                            <button onClick={() => deleteNode(node.id)} className="text-red-500 hover:text-red-400">
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-3 space-y-3">
                            <input 
                                type="text" 
                                value={node.data.label}
                                onChange={(e) => updateNodeData(node.id, { label: e.target.value })}
                                className={`w-full bg-transparent text-sm font-bold focus:outline-none border-b border-transparent focus:border-current ${isDark ? 'text-white' : 'text-black'}`}
                            />
                            
                            {node.type === 'INPUT' && (
                                <textarea 
                                    className={`w-full h-24 text-xs p-2 rounded border resize-none focus:outline-none ${isDark ? 'bg-black border-neutral-700 text-white' : 'bg-gray-50 border-gray-300 text-black'}`}
                                    placeholder="Enter text..."
                                    value={node.data.value}
                                    onChange={(e) => updateNodeData(node.id, { value: e.target.value })}
                                    onMouseDown={e => e.stopPropagation()} // Allow text selection
                                />
                            )}

                            {node.type === 'LLM' && (
                                <>
                                    <textarea 
                                        className={`w-full h-16 text-xs p-2 rounded border resize-none focus:outline-none ${isDark ? 'bg-black border-neutral-700 text-white' : 'bg-gray-50 border-gray-300 text-black'}`}
                                        placeholder="System Instructions..."
                                        value={node.data.systemPrompt}
                                        onChange={(e) => updateNodeData(node.id, { systemPrompt: e.target.value })}
                                        onMouseDown={e => e.stopPropagation()}
                                    />
                                    {node.data.status === 'running' && <div className="text-[10px] text-lime-400 animate-pulse font-bold uppercase">Processing...</div>}
                                    {node.data.status === 'success' && <div className="text-[10px] text-green-500 font-bold uppercase">Complete</div>}
                                    {node.data.status === 'error' && <div className="text-[10px] text-red-500 font-bold uppercase">Error</div>}
                                </>
                            )}

                            {node.type === 'OUTPUT' && (
                                <div className={`w-full h-32 overflow-y-auto text-xs p-2 rounded border ${isDark ? 'bg-black border-neutral-700 text-neutral-300' : 'bg-gray-50 border-gray-300 text-gray-700'}`}>
                                    {node.data.value || <span className="opacity-50 italic">Waiting for output...</span>}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
  );
};

export default NodeOrchestratorSection;
