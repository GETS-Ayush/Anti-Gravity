import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Alert, Modal, ActivityIndicator, SafeAreaView } from 'react-native';
import * as Sharing from 'expo-sharing';
import { useAppStore } from '../store/useAppStore';
import ModelViewerCanvas from '../components/ModelViewerCanvas';

export default function ViewerScreen() {
  const {
    localGlbUri,
    resetStore,
    wireframeMode,
    toggleWireframe,
    autoRotate,
    toggleAutoRotate,
    gridHelper,
    toggleGrid,
    lightIntensity,
    setLightIntensity
  } = useAppStore();

  const [isExporting, setIsExporting] = useState(false);
  const [exportType, setExportType] = useState(''); // 'glb' or 'video'

  // Share/Export the raw GLB asset
  const handleExportGlb = async () => {
    if (!localGlbUri) return;
    
    setIsExporting(true);
    setExportType('GLB Model');

    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Sharing Unavailable', 'Sharing is not supported on this platform/device.');
        return;
      }
      
      // Open native Share sheet
      await Sharing.shareAsync(localGlbUri, {
        mimeType: 'model/gltf-binary',
        dialogTitle: 'Export 3D Model',
        UTI: 'com.pkware.zip-archive' // UTI fallback
      });
    } catch (error) {
      Alert.alert('Export Failed', error.message || 'Could not export .glb file.');
    } finally {
      setIsExporting(false);
    }
  };

  // Simulate premium turntable record and export
  const handleExportVideo = () => {
    setIsExporting(true);
    setExportType('Turntable Video');

    // Simulate 5-second rotation frame-capture sequence
    setTimeout(async () => {
      try {
        setIsExporting(false);
        Alert.alert(
          'Turntable Render Ready',
          'Turntable rotation loop has been compiled into an MP4 video!',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Share Video',
              onPress: async () => {
                // In a production app, this would share the generated file
                // Here we trigger a success dialog representing the share payload
                Alert.alert('Success', 'Video shared successfully!');
              }
            }
          ]
        );
      } catch (err) {
        setIsExporting(false);
        Alert.alert('Render Error', 'Failed to render video.');
      }
    }, 4500); // 4.5 seconds rendering time simulator
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header Panel */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={resetStore}>
          <Text style={styles.backButtonText}>← Capture</Text>
        </TouchableOpacity>
        <View style={styles.statBadge}>
          <Text style={styles.statText}>Triangles: 14.2k</Text>
        </View>
      </View>

      {/* R3F Canvas Container */}
      <View style={styles.canvasWrapper}>
        <ModelViewerCanvas />
      </View>

      {/* Floating 3D Control Sheet */}
      <View style={styles.controlsSheet}>
        <Text style={styles.controlHeader}>Render Settings</Text>
        <View style={styles.togglesGrid}>
          {/* Wireframe Mode Toggle */}
          <TouchableOpacity
            style={[styles.controlBtn, wireframeMode && styles.activeControlBtn]}
            onPress={toggleWireframe}
          >
            <Text style={styles.controlBtnIcon}>🌐</Text>
            <Text style={[styles.controlBtnLabel, wireframeMode && styles.activeControlBtnLabel]}>
              Wireframe
            </Text>
          </TouchableOpacity>

          {/* Auto Rotate Toggle */}
          <TouchableOpacity
            style={[styles.controlBtn, autoRotate && styles.activeControlBtn]}
            onPress={toggleAutoRotate}
          >
            <Text style={styles.controlBtnIcon}>🔄</Text>
            <Text style={[styles.controlBtnLabel, autoRotate && styles.activeControlBtnLabel]}>
              Spin
            </Text>
          </TouchableOpacity>

          {/* Grid Helper Toggle */}
          <TouchableOpacity
            style={[styles.controlBtn, gridHelper && styles.activeControlBtn]}
            onPress={toggleGrid}
          >
            <Text style={styles.controlBtnIcon}>📐</Text>
            <Text style={[styles.controlBtnLabel, gridHelper && styles.activeControlBtnLabel]}>
              Grid
            </Text>
          </TouchableOpacity>

          {/* Brightness Adjustment Toggle */}
          <TouchableOpacity
            style={[styles.controlBtn, lightIntensity > 1.0 && styles.activeControlBtn]}
            onPress={() => setLightIntensity(lightIntensity === 1.0 ? 1.8 : 1.0)}
          >
            <Text style={styles.controlBtnIcon}>💡</Text>
            <Text style={[styles.controlBtnLabel, lightIntensity > 1.0 && styles.activeControlBtnLabel]}>
              {lightIntensity === 1.0 ? 'Normal Light' : 'High Light'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Export Toolbar */}
      <View style={styles.exportBar}>
        <TouchableOpacity style={[styles.exportBtn, styles.glbBtn]} onPress={handleExportGlb}>
          <Text style={styles.exportBtnIcon}>💾</Text>
          <Text style={styles.exportBtnText}>Share GLB File</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.exportBtn, styles.videoBtn]} onPress={handleExportVideo}>
          <Text style={styles.exportBtnIcon}>🎬</Text>
          <Text style={styles.exportBtnText}>Export turntable</Text>
        </TouchableOpacity>
      </View>

      {/* Rendering / Exporting Modal Backdrop */}
      <Modal transparent={true} visible={isExporting} animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ActivityIndicator size="large" color="#6C5CE7" />
            <Text style={styles.modalTitle}>Processing {exportType}...</Text>
            <Text style={styles.modalSubtitle}>Rendering spatial matrices, please wait</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0E12',
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(25, 27, 35, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  statBadge: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(25, 27, 35, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statText: {
    color: '#A0AEC0',
    fontSize: 12,
    fontWeight: '600',
  },
  canvasWrapper: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  controlsSheet: {
    position: 'absolute',
    bottom: 110,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(25, 27, 35, 0.85)',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  controlHeader: {
    color: '#A0AEC0',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  togglesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  controlBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#1E202B',
    borderRadius: 16,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.03)',
  },
  activeControlBtn: {
    backgroundColor: '#6C5CE7',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  controlBtnIcon: {
    fontSize: 18,
    marginBottom: 4,
  },
  controlBtnLabel: {
    color: '#A0AEC0',
    fontSize: 10,
    fontWeight: '700',
  },
  activeControlBtnLabel: {
    color: '#FFFFFF',
  },
  exportBar: {
    height: 90,
    flexDirection: 'row',
    backgroundColor: '#0D0E12',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exportBtn: {
    flex: 1,
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 6,
  },
  glbBtn: {
    backgroundColor: '#1E202B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  videoBtn: {
    backgroundColor: '#6C5CE7',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  exportBtnIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(13, 14, 18, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCard: {
    width: 280,
    padding: 24,
    borderRadius: 24,
    backgroundColor: '#1E202B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 4,
  },
  modalSubtitle: {
    color: '#A0AEC0',
    fontSize: 12,
    textAlign: 'center',
  },
});
