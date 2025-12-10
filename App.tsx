import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Loader } from '@react-three/drei';
import Experience from './components/Experience';
import Overlay from './components/Overlay';
import { TreeState } from './types';

const App: React.FC = () => {
  const [treeState, setTreeState] = useState<TreeState>(TreeState.CHAOS);

  return (
    <div className="w-full h-screen relative bg-[#020804]">
      {/* 3D Scene */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 4, 20], fov: 45 }}
        gl={{ antialias: false, stencil: false, alpha: false }}
      >
        <Suspense fallback={null}>
          <Experience treeState={treeState} />
        </Suspense>
        <OrbitControls 
          enablePan={false} 
          minPolarAngle={Math.PI / 4} 
          maxPolarAngle={Math.PI / 1.8}
          minDistance={10}
          maxDistance={35}
          autoRotate={treeState === TreeState.FORMED}
          autoRotateSpeed={0.5}
        />
      </Canvas>

      {/* Loading Screen */}
      <Loader 
        containerStyles={{ backgroundColor: '#020804' }}
        innerStyles={{ width: '200px', backgroundColor: '#333' }}
        barStyles={{ backgroundColor: '#d4af37', height: '5px' }}
        dataStyles={{ fontFamily: 'Cinzel', color: '#d4af37' }}
      />

      {/* UI Overlay */}
      <Overlay treeState={treeState} setTreeState={setTreeState} />
    </div>
  );
};

export default App;