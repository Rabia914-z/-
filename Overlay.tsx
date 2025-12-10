import React from 'react';
import { TreeState } from '../types';

interface OverlayProps {
  treeState: TreeState;
  setTreeState: (state: TreeState) => void;
}

const Overlay: React.FC<OverlayProps> = ({ treeState, setTreeState }) => {
  const isFormed = treeState === TreeState.FORMED;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 z-10">
      {/* Header */}
      <div className="w-full text-center mt-4">
        <h1 className="text-4xl md:text-6xl font-bold text-[#d4af37] tracking-widest drop-shadow-lg" style={{ fontFamily: 'Cinzel, serif' }}>
          THE GRAND LUXURY
        </h1>
        <div className="h-0.5 w-32 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent mx-auto mt-2"></div>
        <p className="text-[#a8cfbd] mt-2 text-sm tracking-[0.3em] uppercase">
          Interactive Holiday Experience
        </p>
      </div>

      {/* Controls */}
      <div className="w-full flex justify-center mb-8 pointer-events-auto">
        <button
          onClick={() => setTreeState(isFormed ? TreeState.CHAOS : TreeState.FORMED)}
          className={`
            group relative px-12 py-4 border border-[#d4af37] 
            transition-all duration-700 ease-out overflow-hidden
            bg-black/40 backdrop-blur-md
          `}
        >
          <div className={`
            absolute inset-0 bg-[#d4af37] transition-transform duration-500 ease-in-out origin-left
            ${isFormed ? 'scale-x-0' : 'scale-x-100 opacity-10'}
          `}></div>
          
          <span className="relative z-10 text-[#d4af37] font-bold text-lg tracking-widest uppercase" style={{ fontFamily: 'Cinzel, serif' }}>
            {isFormed ? "Release to Chaos" : "Assemble the Form"}
          </span>
          
          {/* Decorative corners */}
          <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#d4af37]"></div>
          <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#d4af37]"></div>
          <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#d4af37]"></div>
          <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#d4af37]"></div>
        </button>
      </div>

      {/* Footer / Status */}
      <div className="absolute bottom-8 left-8 text-[#d4af37]/60 text-xs font-mono">
        STATUS: <span className={isFormed ? "text-emerald-400" : "text-red-400"}>{treeState}</span>
      </div>
    </div>
  );
};

export default Overlay;