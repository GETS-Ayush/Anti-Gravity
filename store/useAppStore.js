import { create } from 'zustand';
import * as FileSystem from 'expo-file-system';
import { cacheAsset } from '../utils/assetCacheManager';

export const APP_STATES = {
  CAPTURE: 'CAPTURE',
  WAITING: 'WAITING',
  VIEWER: 'VIEWER',
  ERROR: 'ERROR'
};

const BASE_API_URL = 'https://api.antigravity3d.com/v1';

export const useAppStore = create((set, get) => ({
  // Core Application States
  appState: APP_STATES.CAPTURE,
  croppedImageUri: null,
  glbUrl: null,
  localGlbUri: null,
  
  // API Polling & Status
  jobId: null,
  progress: 0,
  errorMessage: null,
  isMockMode: true, // Enabled by default to allow UI/UX review without active API keys

  // 3D Canvas Settings
  wireframeMode: false,
  autoRotate: true,
  gridHelper: false,
  lightIntensity: 1.0,

  // Set App View
  setAppState: (state) => set({ appState: state }),

  // Set Image URI
  setCroppedImageUri: (uri) => set({ croppedImageUri: uri, appState: APP_STATES.WAITING }),

  // Toggle Canvas Settings
  toggleWireframe: () => set((state) => ({ wireframeMode: !state.wireframeMode })),
  toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),
  toggleGrid: () => set((state) => ({ gridHelper: !state.gridHelper })),
  setLightIntensity: (intensity) => set({ lightIntensity: intensity }),
  setMockMode: (isMock) => set({ isMockMode: isMock }),

  // Reset Zustand Store
  resetStore: () => set({
    appState: APP_STATES.CAPTURE,
    croppedImageUri: null,
    glbUrl: null,
    localGlbUri: null,
    jobId: null,
    progress: 0,
    errorMessage: null
  }),

  // Start 3D Generation Pipeline
  start3DGeneration: async (imageUri) => {
    set({ progress: 0, errorMessage: null, appState: APP_STATES.WAITING });
    const isMock = get().isMockMode;

    if (isMock) {
      await get().runMockGeneration();
      return;
    }

    try {
      // 1. Upload Image to 3D Generation API
      const uploadResult = await FileSystem.uploadAsync(
        `${BASE_API_URL}/generate`,
        imageUri,
        {
          fieldName: 'image',
          httpMethod: 'POST',
          uploadType: FileSystem.FileSystemUploadType.MULTIPART
        }
      );

      if (uploadResult.status !== 200) {
        throw new Error(`Failed to upload image. Status code: ${uploadResult.status}`);
      }

      const response = JSON.parse(uploadResult.body);
      const jobId = response.job_id;
      set({ jobId });

      // 2. Poll the API for status updates
      await get().pollJobStatus(jobId);

    } catch (error) {
      set({
        appState: APP_STATES.ERROR,
        errorMessage: error.message || 'An error occurred during image upload.'
      });
    }
  },

  // Polling helper
  pollJobStatus: async (jobId) => {
    const pollInterval = 3000; // Poll every 3 seconds
    let attempts = 0;
    const maxAttempts = 30; // Max 90 seconds timeout

    const timer = setInterval(async () => {
      attempts++;
      if (attempts > maxAttempts) {
        clearInterval(timer);
        set({
          appState: APP_STATES.ERROR,
          errorMessage: 'Generation timed out. Please try again.'
        });
        return;
      }

      try {
        const response = await fetch(`${BASE_API_URL}/tasks/${jobId}`);
        if (!response.ok) {
          throw new Error('Failed to query job status');
        }

        const data = await response.json();
        set({ progress: data.progress || 0 });

        if (data.status === 'completed') {
          clearInterval(timer);
          set({ glbUrl: data.glb_url });

          // Download and Cache GLB locally
          const localUri = await cacheAsset(data.glb_url);
          set({
            localGlbUri: localUri,
            appState: APP_STATES.VIEWER,
            progress: 100
          });

        } else if (data.status === 'failed') {
          clearInterval(timer);
          set({
            appState: APP_STATES.ERROR,
            errorMessage: data.error || 'Generative API failed to build the 3D model.'
          });
        }
      } catch (error) {
        clearInterval(timer);
        set({
          appState: APP_STATES.ERROR,
          errorMessage: error.message || 'Error occurred while polling 3D API.'
        });
      }
    }, pollInterval);
  },

  // Mock Generation Pipeline (For Demo & Design QA)
  runMockGeneration: async () => {
    let currentProgress = 0;
    const mockInterval = 1000; // Increment progress every second

    const mockTimer = setInterval(async () => {
      currentProgress += Math.floor(Math.random() * 10) + 5;
      if (currentProgress >= 100) {
        currentProgress = 100;
        clearInterval(mockTimer);

        // Mock GLB Url (using a public sample model)
        const mockGlbUrl = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Duck/glTF-Binary/Duck.glb';
        
        try {
          const localUri = await cacheAsset(mockGlbUrl);
          set({
            glbUrl: mockGlbUrl,
            localGlbUri: localUri,
            appState: APP_STATES.VIEWER,
            progress: 100
          });
        } catch (err) {
          set({
            appState: APP_STATES.ERROR,
            errorMessage: 'Failed to download and render mock model: ' + err.message
          });
        }
      } else {
        set({ progress: currentProgress });
      }
    }, mockInterval);
  }
}));
