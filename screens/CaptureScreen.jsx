import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, Alert, SafeAreaView, Switch } from 'react-native';
import { Camera, CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { useAppStore } from '../store/useAppStore';

export default function CaptureScreen() {
  const { start3DGeneration, isMockMode, setMockMode } = useAppStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraFacing, setCameraFacing] = useState('back');
  const [selectedImage, setSelectedImage] = useState(null);
  const cameraRef = useRef(null);

  // Ask for camera permission on load
  useEffect(() => {
    if (!permission || !permission.granted) {
      requestPermission();
    }
  }, [permission]);

  // Launch gallery picker
  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Please grant photo library access to upload images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1], // Square cropping
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      processAndConfirmImage(result.assets[0].uri);
    }
  };

  // Capture photo using CameraView
  const capturePhoto = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.85,
          skipProcessing: false
        });
        if (photo && photo.uri) {
          processAndConfirmImage(photo.uri);
        }
      } catch (err) {
        Alert.alert('Capture Error', 'Failed to capture photo. Try picking from the gallery.');
      }
    }
  };

  // Client-side crop & resize to maximize API latency efficiency
  const processAndConfirmImage = async (uri) => {
    try {
      // Downscale to 1024x1024 to minimize network bandwidth/generation time
      const manipulated = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1024, height: 1024 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );
      setSelectedImage(manipulated.uri);
    } catch (error) {
      setSelectedImage(uri); // Fallback to raw uri
    }
  };

  // Submit optimized image to API
  const handleGenerate = () => {
    if (selectedImage) {
      start3DGeneration(selectedImage);
    }
  };

  // Cancel selection
  const handleCancelSelection = () => {
    setSelectedImage(null);
  };

  if (!permission) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.infoText}>Loading permissions...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.infoText}>We need camera permissions to scan your object.</Text>
        <TouchableOpacity style={styles.grantButton} onPress={requestPermission}>
          <Text style={styles.grantButtonText}>Grant Access</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.galleryFallback} onPress={pickFromGallery}>
          <Text style={styles.galleryFallbackText}>Or select from library</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Dev Mode Panel */}
      <View style={styles.devPanel}>
        <Text style={styles.devLabel}>Simulation Mode (Offline GLB)</Text>
        <Switch
          value={isMockMode}
          onValueChange={setMockMode}
          trackColor={{ false: '#4A4B53', true: '#6C5CE7' }}
          thumbColor={isMockMode ? '#a29bfe' : '#f4f3f4'}
        />
      </View>

      {selectedImage ? (
        // Crop/Preview Mode Overlay
        <View style={styles.previewContainer}>
          <Text style={styles.previewTitle}>Optimize Alignment</Text>
          <Text style={styles.previewSubtitle}>Ensure the object is centered and fills the square boundary.</Text>
          
          <View style={styles.cropOverlayWrapper}>
            <Image source={{ uri: selectedImage }} style={styles.previewImage} />
            <View style={styles.cropGridLines} />
          </View>

          <View style={styles.buttonRow}>
            <TouchableOpacity style={[styles.navBtn, styles.btnCancel]} onPress={handleCancelSelection}>
              <Text style={styles.navBtnText}>Retake</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.navBtn, styles.btnConfirm]} onPress={handleGenerate}>
              <Text style={[styles.navBtnText, styles.confirmTxt]}>Generate 3D</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        // Camera Viewfinder Mode
        <View style={styles.viewfinderContainer}>
          <CameraView 
            style={styles.camera} 
            facing={cameraFacing}
            ref={cameraRef}
          >
            {/* Focal guide circle/square */}
            <View style={styles.viewfinderOverlay}>
              <View style={styles.scannerTarget} />
              <Text style={styles.scannerGuidance}>Align object within target</Text>
            </View>
          </CameraView>

          {/* Camera Controls Panel */}
          <View style={styles.controlsBar}>
            <TouchableOpacity style={styles.galleryButton} onPress={pickFromGallery}>
              <Text style={styles.galleryIcon}>🖼️</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.shutterButton} onPress={capturePhoto}>
              <View style={styles.shutterInner} />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.flipButton} 
              onPress={() => setCameraFacing(prev => prev === 'back' ? 'front' : 'back')}
            >
              <Text style={styles.flipIcon}>🔄</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0E12',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#0D0E12',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  infoText: {
    color: '#A0AEC0',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  grantButton: {
    backgroundColor: '#6C5CE7',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  grantButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  galleryFallback: {
    marginTop: 20,
  },
  galleryFallbackText: {
    color: '#a29bfe',
    fontSize: 14,
  },
  devPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(25, 27, 35, 0.9)',
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  devLabel: {
    color: '#A0AEC0',
    fontSize: 12,
    fontWeight: '600',
  },
  viewfinderContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  camera: {
    flex: 1,
  },
  viewfinderOverlay: {
    flex: 1,
    backgroundColor: 'rgba(13, 14, 18, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerTarget: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#6C5CE7',
    borderRadius: 20,
    backgroundColor: 'transparent',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
  scannerGuidance: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 20,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  controlsBar: {
    height: 110,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#0D0E12',
    paddingBottom: 16,
  },
  shutterButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#6C5CE7',
  },
  galleryButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1E202B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryIcon: {
    fontSize: 22,
  },
  flipButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1E202B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flipIcon: {
    fontSize: 22,
  },
  previewContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  previewTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
  },
  previewSubtitle: {
    color: '#A0AEC0',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 24,
  },
  cropOverlayWrapper: {
    position: 'relative',
    width: 280,
    height: 280,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#6C5CE7',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  cropGridLines: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderStyle: 'dashed',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 40,
    paddingHorizontal: 12,
  },
  navBtn: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  btnCancel: {
    backgroundColor: '#1E202B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  btnConfirm: {
    backgroundColor: '#6C5CE7',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  navBtnText: {
    color: '#A0AEC0',
    fontSize: 16,
    fontWeight: '700',
  },
  confirmTxt: {
    color: '#FFFFFF',
  },
});
