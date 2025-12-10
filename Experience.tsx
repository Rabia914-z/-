import React from 'react';
import { Environment } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { TreeState } from '../types';
import Foliage from './Foliage';
import Ornaments from './Ornaments';

interface ExperienceProps {
  treeState: TreeState;
}

const Experience: React.FC<ExperienceProps> = ({ treeState }) => {
  return (
    <>
      <color attach="background" args={['#010a05']} />
      
      {/* Lighting */}
      <Environment preset="lobby" />
      <ambientLight intensity={0.5} color="#002211" />
      <spotLight 
        position={[10, 20, 10]} 
        angle={0.25} 
        penumbra={1} 
        intensity={2} 
        color="#ffebaa" 
        castShadow 
      />
      <pointLight position={[-5, 5, 5]} intensity={1} color="#d4af37" />

      {/* Objects */}
      <group position={[0, -5, 0]}>
        <Foliage treeState={treeState} />
        <Ornaments treeState={treeState} />
      </group>

      {/* Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom 
          luminanceThreshold={0.8} 
          mipmapBlur 
          intensity={1.2} 
          radius={0.4}
        />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
};

export default Experience;