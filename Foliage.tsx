import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState } from '../types';

// Custom Shader Material for GPU-based interpolation
const FoliageMaterial = {
  vertexShader: `
    uniform float uTime;
    uniform float uProgress;
    attribute vec3 aChaosPos;
    attribute vec3 aTargetPos;
    attribute float aRandom;
    
    varying vec3 vColor;
    varying float vAlpha;

    // Cubic easing for smooth movement
    float cubicInOut(float t) {
      return t < 0.5
        ? 4.0 * t * t * t
        : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
    }

    void main() {
      // Interpolate position based on progress
      float t = cubicInOut(uProgress);
      
      // Add a little noise to the chaos motion
      vec3 chaos = aChaosPos + vec3(
        sin(uTime * 0.5 + aRandom * 10.0) * 0.5,
        cos(uTime * 0.3 + aRandom * 10.0) * 0.5,
        sin(uTime * 0.7 + aRandom * 10.0) * 0.5
      );

      vec3 pos = mix(chaos, aTargetPos, t);

      // Swirling effect during transition
      float angle = (1.0 - t) * aRandom * 10.0;
      float sa = sin(angle);
      float ca = cos(angle);
      // Rotate around Y axis during assembly
      if (t < 0.99 && t > 0.01) {
          float x = pos.x * ca - pos.z * sa;
          float z = pos.x * sa + pos.z * ca;
          pos.x = x;
          pos.z = z;
      }

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      // Size attenuation
      gl_PointSize = (4.0 * (1.0 + aRandom)) * (10.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;

      // Color Mixing: Emerald Green to deep forest green
      vec3 color1 = vec3(0.0, 0.4, 0.2); // Emerald
      vec3 color2 = vec3(0.0, 0.1, 0.05); // Dark Forest
      vec3 color3 = vec3(0.8, 0.7, 0.2); // Gold Dust

      // Twinkle effect
      float twinkle = sin(uTime * 2.0 + aRandom * 100.0) * 0.5 + 0.5;
      
      vec3 baseColor = mix(color1, color2, aRandom);
      if (aRandom > 0.95) baseColor = color3; // Occasional gold dust

      vColor = baseColor + (vec3(0.1) * twinkle);
      vAlpha = 0.8 + 0.2 * twinkle;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      // Circular particle
      vec2 center = gl_PointCoord - vec2(0.5);
      float dist = length(center);
      if (dist > 0.5) discard;

      // Soft edge
      float alpha = vAlpha * (1.0 - smoothstep(0.3, 0.5, dist));
      
      gl_FragColor = vec4(vColor, alpha);
    }
  `
};

interface FoliageProps {
  treeState: TreeState;
}

const COUNT = 15000;
const RADIUS_CHAOS = 25;
const TREE_HEIGHT = 14;
const TREE_RADIUS = 5;

const Foliage: React.FC<FoliageProps> = ({ treeState }) => {
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const progressRef = useRef(0);

  // Generate Geometry Data once
  const { positions, chaosPositions, targetPositions, randoms } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const chaosPositions = new Float32Array(COUNT * 3);
    const targetPositions = new Float32Array(COUNT * 3);
    const randoms = new Float32Array(COUNT);

    for (let i = 0; i < COUNT; i++) {
      // 1. Random Chaos Position (Sphere)
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = RADIUS_CHAOS * Math.cbrt(Math.random()); // Cubic root for uniform sphere distribution
      
      const cx = r * Math.sin(phi) * Math.cos(theta);
      const cy = r * Math.sin(phi) * Math.sin(theta);
      const cz = r * Math.cos(phi);

      chaosPositions[i * 3] = cx;
      chaosPositions[i * 3 + 1] = cy + 10; // Lift chaos up slightly
      chaosPositions[i * 3 + 2] = cz;

      // 2. Target Tree Position (Cone)
      // Height from 0 to TREE_HEIGHT
      const h = Math.random() * TREE_HEIGHT;
      // Radius at this height (linear taper)
      const maxR = TREE_RADIUS * (1 - h / TREE_HEIGHT);
      const radiusAtH = Math.random() * maxR; // Fill inside the cone volume too
      const angle = Math.random() * Math.PI * 2;

      const tx = radiusAtH * Math.cos(angle);
      const ty = h;
      const tz = radiusAtH * Math.sin(angle);

      targetPositions[i * 3] = tx;
      targetPositions[i * 3 + 1] = ty;
      targetPositions[i * 3 + 2] = tz;

      // 3. Initial Position (start at Chaos)
      positions[i * 3] = cx;
      positions[i * 3 + 1] = cy;
      positions[i * 3 + 2] = cz;

      // 4. Random attribute for variety
      randoms[i] = Math.random();
    }

    return { positions, chaosPositions, targetPositions, randoms };
  }, []);

  useFrame((state, delta) => {
    if (!materialRef.current) return;

    // Update Uniforms
    materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;

    // Smooth Progress Interpolation
    const targetProgress = treeState === TreeState.FORMED ? 1.0 : 0.0;
    // Slower transition for a majestic feel
    progressRef.current = THREE.MathUtils.damp(progressRef.current, targetProgress, 1.5, delta);
    
    materialRef.current.uniforms.uProgress.value = progressRef.current;
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aChaosPos"
          count={chaosPositions.length / 3}
          array={chaosPositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aTargetPos"
          count={targetPositions.length / 3}
          array={targetPositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          count={randoms.length / 3}
          array={randoms}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={FoliageMaterial.vertexShader}
        fragmentShader={FoliageMaterial.fragmentShader}
        transparent
        depthWrite={false}
        uniforms={{
          uTime: { value: 0 },
          uProgress: { value: 0 }
        }}
      />
    </points>
  );
};

export default Foliage;