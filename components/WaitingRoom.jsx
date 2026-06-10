import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, Animated, Dimensions, Easing } from 'react-native';
import Svg, { Line, Circle } from 'react-native-svg';
import { useAppStore } from '../store/useAppStore';

const { width } = Dimensions.get('window');

// 3D coordinates for an Octahedron (6 vertices, 12 edges)
const vertices = [
  { x: 0, y: 1.2, z: 0 },   // Top
  { x: 1, y: 0, z: 1 },     // Mid-front-right
  { x: -1, y: 0, z: 1 },    // Mid-front-left
  { x: -1, y: 0, z: -1 },   // Mid-back-left
  { x: 1, y: 0, z: -1 },    // Mid-back-right
  { x: 0, y: -1.2, z: 0 }  // Bottom
];

const edges = [
  [0, 1], [0, 2], [0, 3], [0, 4], // Top to mid
  [1, 2], [2, 3], [3, 4], [4, 1], // Mid ring
  [5, 1], [5, 2], [5, 3], [5, 4]  // Bottom to mid
];

const LOADING_STATUSES = [
  'Analyzing image depth...',
  'Extracting spatial features...',
  'Constructing dense point cloud...',
  'Generating surface topology...',
  'Stitching texture coordinates...',
  'Optimizing vertex density...',
  'Draco compressing mesh data...',
  'Verifying polygon indices...'
];

export default function WaitingRoom() {
  const { progress } = useAppStore();
  const [statusIndex, setStatusIndex] = useState(0);
  
  // Animation values
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.8)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Cycle status messages
  useEffect(() => {
    const statusTimer = setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % LOADING_STATUSES.length);
    }, 3500);

    return () => clearInterval(statusTimer);
  }, []);

  // Continuous rotation and pulse animations
  useEffect(() => {
    // Rotation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 8000,
        easing: Easing.linear,
        useNativeDriver: true
      })
    ).start();

    // Pulse glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.85,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    ).start();
  }, [rotateAnim, pulseAnim]);

  // Smooth progress transitions
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress / 100,
      duration: 500,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false
    }).start();
  }, [progress, progressAnim]);

  // Project 3D vertices to 2D screen space based on rotation angle
  const getProjectedCoords = (angleRad) => {
    const scale = 80;
    const centerX = 150;
    const centerY = 150;

    // Pitch (tilt)
    const pitch = 0.5; // Fixed tilt angle
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    // Yaw (rotation)
    const cosY = Math.cos(angleRad);
    const sinY = Math.sin(angleRad);

    return vertices.map((v) => {
      // 1. Rotate Y (Yaw)
      let x1 = v.x * cosY - v.z * sinY;
      let z1 = v.x * sinY + v.z * cosY;

      // 2. Rotate X (Pitch)
      let y2 = v.y * cosP - z1 * sinP;
      let z2 = v.y * sinP + z1 * cosP;

      // 3. Project to 2D
      return {
        x: centerX + x1 * scale,
        y: centerY - y2 * scale,
        z: z2 // Keep depth information
      };
    });
  };

  // Interpolate rotation animation to angle in radians
  const angle = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2 * Math.PI]
  });

  // Since Animated.Value cannot be read directly during render,
  // we can use a Listener or standard React state to trigger render updates.
  const [currentAngle, setCurrentAngle] = useState(0);

  useEffect(() => {
    const listenerId = rotateAnim.addListener(({ value }) => {
      setCurrentAngle(value * 2 * Math.PI);
    });
    return () => {
      rotateAnim.removeListener(listenerId);
    };
  }, [rotateAnim]);

  const projectedVertices = getProjectedCoords(currentAngle);

  // Styling interpolations
  const widthPercentage = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%']
  });

  return (
    <View style={styles.container}>
      {/* Radiant Background Blur */}
      <View style={styles.glowingOrb} />

      {/* 3D Wireframe Canvas */}
      <Animated.View style={[styles.canvasContainer, { transform: [{ scale: pulseAnim }] }]}>
        <Svg width="300" height="300" viewBox="0 0 300 300">
          {/* Draw Edges */}
          {edges.map(([idxA, idxB], i) => {
            const ptA = projectedVertices[idxA];
            const ptB = projectedVertices[idxB];
            
            // Adjust edge opacity based on progress. More progress = more edges fully drawn
            const edgeThreshold = (i / edges.length) * 0.8;
            const progressRatio = progress / 100;
            const strokeOpacity = progressRatio >= edgeThreshold ? 0.75 : 0.2;
            const strokeColor = progressRatio >= edgeThreshold ? '#6C5CE7' : '#4A4B53';
            const strokeWidth = progressRatio >= edgeThreshold ? 1.5 : 0.8;

            return (
              <Line
                key={`edge-${i}`}
                x1={ptA.x}
                y1={ptA.y}
                x2={ptB.x}
                y2={ptB.y}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeOpacity={strokeOpacity}
              />
            );
          })}

          {/* Draw Vertices */}
          {projectedVertices.map((pt, i) => {
            const nodeThreshold = (i / vertices.length) * 0.7;
            const progressRatio = progress / 100;
            const color = progressRatio >= nodeThreshold ? '#a29bfe' : '#4A4B53';
            const radius = progressRatio >= nodeThreshold ? 5 : 3;

            return (
              <Circle
                key={`node-${i}`}
                cx={pt.x}
                cy={pt.y}
                r={radius}
                fill={color}
                opacity={0.9}
              />
            );
          })}
        </Svg>
      </Animated.View>

      {/* Progress & Log Card */}
      <View style={styles.card}>
        <Text style={styles.title}>Synthesizing Spatial Mesh</Text>
        <Text style={styles.statusText}>{LOADING_STATUSES[statusIndex]}</Text>

        {/* Custom Progress Bar */}
        <View style={styles.progressBarBg}>
          <Animated.View style={[styles.progressBarFill, { width: widthPercentage }]} />
        </View>

        <Text style={styles.progressPercent}>{Math.round(progress)}%</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0E12',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  glowingOrb: {
    position: 'absolute',
    top: '30%',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: '#6C5CE7',
    opacity: 0.15,
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 100,
    elevation: 20,
  },
  canvasContainer: {
    width: 300,
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  card: {
    width: width - 48,
    backgroundColor: 'rgba(25, 27, 35, 0.7)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  statusText: {
    color: '#A0AEC0',
    fontSize: 14,
    height: 20,
    textAlign: 'center',
    marginBottom: 24,
  },
  progressBarBg: {
    width: '100%',
    height: 6,
    backgroundColor: '#1E202B',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#6C5CE7',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  progressPercent: {
    color: '#6C5CE7',
    fontSize: 16,
    fontWeight: '800',
  },
});
