import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, OrnamentData } from '../types';

interface OrnamentsProps {
  treeState: TreeState;
}

const ORNAMENT_COUNT = 600;
const TEMP_OBJECT = new THREE.Object3D();
const COLOR_GOLD = new THREE.Color('#FFD700');
const COLOR_RED = new THREE.Color('#8a0303');
const COLOR_SILVER = new THREE.Color('#C0C0C0');

const Ornaments: React.FC<OrnamentsProps> = ({ treeState }) => {
  // We use two instanced meshes: 
  // 1. Boxes (Gifts) - Fewer, larger, slower
  // 2. Spheres (Baubles/Lights) - Many, smaller, faster

  const boxMeshRef = useRef<THREE.InstancedMesh>(null);
  const sphereMeshRef = useRef<THREE.InstancedMesh>(null);
  
  // Data arrays to hold individual logic properties
  const boxData = useRef<OrnamentData[]>([]);
  const sphereData = useRef<OrnamentData[]>([]);

  // Initialize Data
  useMemo(() => {
    boxData.current = [];
    sphereData.current = [];

    for (let i = 0; i < ORNAMENT_COUNT; i++) {
      const isBox = Math.random() > 0.7; // 30% boxes, 70% spheres
      const type = isBox ? 'box' : (Math.random() > 0.5 ? 'ball' : 'light');
      
      // Chaos Position
      const u = Math.random();
      const v = Math.random();
      const phi = Math.acos(2 * v - 1);
      const theta = 2 * Math.PI * u;
      const rChaos = 20 * Math.cbrt(Math.random());
      const cx = rChaos * Math.sin(phi) * Math.cos(theta);
      const cy = rChaos * Math.sin(phi) * Math.sin(theta) + 10;
      const cz = rChaos * Math.cos(phi);

      // Target Position (Tree surface)
      const h = Math.random() * 12; // Height
      const maxR = 4.5 * (1 - h / 14); // slightly inside foliage radius
      const rTree = isBox ? maxR * 1.2 : maxR; // Boxes sit at base or slightly outside
      // If it's a box, prefer lower height
      const finalH = isBox ? h * 0.3 : h; 
      const finalR = isBox ? rTree + 1 : rTree;
      const angle = Math.random() * Math.PI * 2;
      
      const tx = finalR * Math.cos(angle);
      const ty = finalH;
      const tz = finalR * Math.sin(angle);

      // Attributes
      const speed = isBox ? 1.0 : (type === 'light' ? 3.0 : 2.0); // Lights fast, boxes slow
      const scale = isBox ? 0.4 + Math.random() * 0.4 : (type === 'light' ? 0.1 : 0.25);
      const color = isBox 
        ? (Math.random() > 0.5 ? COLOR_GOLD : COLOR_RED) 
        : (type === 'light' ? COLOR_GOLD.clone().addScalar(0.5) : (Math.random() > 0.5 ? COLOR_GOLD : COLOR_SILVER));

      const data: OrnamentData = {
        id: i,
        type,
        color: color.getStyle(), // Stored as string for debug/re-use if needed, but we set instance color directly
        chaosPos: [cx, cy, cz],
        targetPos: [tx, ty, tz],
        speed,
        scale
      };

      if (isBox) boxData.current.push(data);
      else sphereData.current.push(data);
    }
  }, []);

  // Initialize Colors
  useLayoutEffect(() => {
    if (boxMeshRef.current) {
      boxData.current.forEach((d, i) => {
        boxMeshRef.current!.setColorAt(i, new THREE.Color(d.color));
      });
      boxMeshRef.current.instanceColor!.needsUpdate = true;
    }
    if (sphereMeshRef.current) {
      sphereData.current.forEach((d, i) => {
        sphereMeshRef.current!.setColorAt(i, new THREE.Color(d.color));
      });
      sphereMeshRef.current.instanceColor!.needsUpdate = true;
    }
  }, []);

  // Animation Loop
  useFrame((state, delta) => {
    const isFormed = treeState === TreeState.FORMED;
    const targetFactor = isFormed ? 1 : 0;
    
    const time = state.clock.elapsedTime;

    // Update Boxes
    if (boxMeshRef.current) {
      boxData.current.forEach((data, i) => {
        // Calculate interpolation factor for this specific object based on its speed
        // We simulate a persistent "current position" by lerping a virtual t
        // To simplify for InstancedMesh without persistent position state per frame (complex to sync):
        // We will calculate position based on a global progress that is dampened, modified by speed.
        
        // Actually, for "physics-like" feel, we want different arrival times.
        // Let's use a sigmoid curve shifted by speed.
        
        // Simpler approach: Lerp between coordinates every frame
        // But since we can't easily store 600 vec3s in state without lag, we compute mix per frame.
        // To make them move at different speeds, we adjust the 't' passed to mix.
        
        // We need a uniform "transition progress" from the app, but here we only have boolean state.
        // We'll use a local smooth step.
        
        // Since we don't have per-object persistent state in this variable scope easily accessible for reading previous frame:
        // We will compute position: mix(chaos, target, smoothstep(state_change_time))
        // This is less "physics" and more "choreography", but works well visually if offset by noise.
      });
      
      // REVISION: The prompt asked for specific physics weight. 
      // To do this correctly in React without heavy state overhead, we use a single ref array for current positions.
    }
    
    // Optimized approach: 
    updateMesh(boxMeshRef.current, boxData.current, isFormed, delta, time);
    updateMesh(sphereMeshRef.current, sphereData.current, isFormed, delta, time);

  });

  // Reusable update function
  const currentPositionsMap = useRef(new Map<number, THREE.Vector3>());
  
  const updateMesh = (
    mesh: THREE.InstancedMesh | null, 
    data: OrnamentData[], 
    isFormed: boolean, 
    delta: number,
    time: number
  ) => {
    if (!mesh) return;

    data.forEach((d, i) => {
      // Get or init current position
      // We map via ID to ensure uniqueness across the two arrays if we merged them, 
      // but here indices are local to array. Let's composite a key.
      const key = mesh.id + '_' + i;
      
      if (!currentPositionsMap.current.has(key)) {
        currentPositionsMap.current.set(key, new THREE.Vector3(...d.chaosPos));
      }
      
      const currentPos = currentPositionsMap.current.get(key)!;
      const target = isFormed ? new THREE.Vector3(...d.targetPos) : new THREE.Vector3(...d.chaosPos);
      
      // Floating effect in chaos
      if (!isFormed) {
        target.add(new THREE.Vector3(
          Math.sin(time + d.id) * 0.5,
          Math.cos(time * 0.5 + d.id) * 0.5,
          0
        ));
      }

      // Physics-like Lerp
      // Heavier objects (lower speed) lerp slower
      const lerpFactor = THREE.MathUtils.clamp(delta * d.speed, 0, 1);
      currentPos.lerp(target, lerpFactor);

      // Rotation
      TEMP_OBJECT.position.copy(currentPos);
      TEMP_OBJECT.scale.setScalar(d.scale);
      
      // Rotate boxes, keep spheres mostly static or slow spin
      if (d.type === 'box') {
        TEMP_OBJECT.rotation.set(
          Math.sin(time * 0.5 + d.id),
          Math.cos(time * 0.3 + d.id),
          d.id
        );
      } else {
        TEMP_OBJECT.rotation.set(0, time * 0.5, 0);
      }

      TEMP_OBJECT.updateMatrix();
      mesh.setMatrixAt(i, TEMP_OBJECT.matrix);
    });
    
    mesh.instanceMatrix.needsUpdate = true;
  };

  return (
    <>
      {/* Gift Boxes */}
      <instancedMesh ref={boxMeshRef} args={[undefined, undefined, boxData.current.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial 
          metalness={0.6} 
          roughness={0.2} 
        />
      </instancedMesh>

      {/* Balls and Lights */}
      <instancedMesh ref={sphereMeshRef} args={[undefined, undefined, sphereData.current.length]} castShadow>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial 
          metalness={0.9} 
          roughness={0.1}
          emissive="#d4af37"
          emissiveIntensity={0.2} 
        />
      </instancedMesh>
    </>
  );
};

export default Ornaments;