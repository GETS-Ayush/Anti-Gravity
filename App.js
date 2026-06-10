import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, StatusBar } from 'react-native';
import { useAppStore, APP_STATES } from './store/useAppStore';
import CaptureScreen from './screens/CaptureScreen';
import WaitingRoom from './components/WaitingRoom';
import ViewerScreen from './screens/ViewerScreen';

export default function App() {
  const { appState, errorMessage, resetStore } = useAppStore();

  const renderScreen = () => {
    switch (appState) {
      case APP_STATES.CAPTURE:
        return <CaptureScreen />;
      case APP_STATES.WAITING:
        return <WaitingRoom />;
      case APP_STATES.VIEWER:
        return <ViewerScreen />;
      case APP_STATES.ERROR:
        return (
          <View style={styles.errorContainer}>
            <View style={styles.errorCard}>
              <Text style={styles.errorIcon}>⚠️</Text>
              <Text style={styles.errorTitle}>Generation Failed</Text>
              <Text style={styles.errorMessage}>{errorMessage || 'An unknown network error occurred.'}</Text>
              
              <TouchableOpacity style={styles.retryButton} onPress={resetStore}>
                <Text style={styles.retryButtonText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      default:
        return <CaptureScreen />;
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0D0E12" />
      {renderScreen()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0E12',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#0D0E12',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorCard: {
    width: '100%',
    backgroundColor: 'rgba(25, 27, 35, 0.85)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)', // Soft red border
    padding: 32,
    alignItems: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  errorMessage: {
    color: '#A0AEC0',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  retryButton: {
    width: '100%',
    height: 54,
    backgroundColor: '#6C5CE7',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
