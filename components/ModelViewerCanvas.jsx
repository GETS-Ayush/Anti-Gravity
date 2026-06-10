import React, { Suspense, useRef } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useAppStore } from '../store/useAppStore';
import ModelLoader from './ModelLoader';

// Helper component to rotate model dynamically on the Y-axis
function RotatingContainer({ children }) {
  const groupRef = useRef();
  const { autoRotate } = useAppStore();

  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.4; // 360 rotation in ~15 seconds
    }
  });

  return <group ref={groupRef}>{children}</group>;
}

// Fallback loader rendering within the 3D rendering context
function CanvasLoadingFallback() {
  return (
    <mesh>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshBasicMaterial color="#6C5CE7" wireframe />
    </mesh>
  );
}

export default function ModelViewerCanvas() {
  const { localGlbUri, gridHelper, lightIntensity } = useAppStore();

  if (!localGlbUri) {
    return (
      <View style={styles.errorContainer}>
        <ActivityIndicator size="large" color="#6C5CE7" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Canvas
        camera={{ position: [0, 1.5, 3.5], fov: 50 }}
        shadows
        // Invalidate frame loop when idle to reduce CPU/GPU cycles on mobile devices
        frameloop="demand" 
      >
        {/* Cinematic dark workspace background color */}
        <color attach="background" args={['#0D0E12']} />

        {/* Ambient and Directional Lights with soft shadows */}
        <ambientLight intensity={0.4 * lightIntensity} />
        
        <directionalLight
          position={[5, 10, 5]}
          intensity={0.8 * lightIntensity}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <directionalLight
          position={[-5, 5, -5]}
          intensity={0.3 * lightIntensity}
        />

        <pointLight position={[0, -2, 0]} intensity={0.2 * lightIntensity} />

        {/* Dynamic Grid Floor */}
        {gridHelper && (
          <gridHelper args={[10, 10, '#6C5CE7', '#1E202B']} position={[0, -1, 0]} />
        )}

        {/* Suspendable 3D Mesh Core */}
        <Suspense fallback={<CanvasLoadingFallback />}>
          <RotatingContainer>
            <ModelLoader modelUri={localGlbUri} />
          </RotatingContainer>
        </Suspense>

        {/* Custom Touch Orbit controls mapping for pan/rotate/zoom gestures */}
        <OrbitControls
          enableZoom={true}
          enablePan={true}
          enableRotate={true}
          minDistance={1.0}
          maxDistance={8.0}
          makeDefault
        />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0D0E12',
  },
});
