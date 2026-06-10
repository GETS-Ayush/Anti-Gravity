import React, { useEffect } from 'react';
import { useGLTF, Center } from '@react-three/drei';
import { useAppStore } from '../store/useAppStore';

export default function ModelLoader({ modelUri }) {
  // Load GLB file using Drei's loader hook
  // In Expo, useGLTF resolves the local cache URI correctly
  const { scene } = useGLTF(modelUri);
  const { wireframeMode } = useAppStore();

  useEffect(() => {
    if (scene) {
      scene.traverse((child) => {
        if (child.isMesh) {
          // Enable basic shadow casting & receiving for depth perception
          child.castShadow = true;
          child.receiveShadow = true;

          // Toggle wireframe based on state store
          if (child.material) {
            child.material.wireframe = wireframeMode;
            // Optimize material details for lower-end devices
            child.material.roughness = 0.6;
            child.material.metalness = 0.2;
          }
        }
      });
    }
  }, [scene, wireframeMode]);

  if (!scene) return null;

  return (
    <Center>
      <primitive object={scene} scale={1.5} />
    </Center>
  );
}

// Pre-cache cleanup helper
useGLTF.clear = () => {
  // Custom cleanup logic can go here if needed to avoid memory leaks
};
