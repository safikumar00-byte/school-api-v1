import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import {
  getNetworkSnapshot,
  subscribeNetworkStatus,
  reportNetworkFailure,
  reportNetworkSuccess,
  setNetworkReconnecting,
  NetworkSnapshot,
} from '@/api/offlineCache';
import { apiService } from '@/api/apiService';

interface NetworkContextType extends NetworkSnapshot {
  retryConnection: () => Promise<boolean>;
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined);

export const useNetwork = () => {
  const ctx = useContext(NetworkContext);
  if (!ctx) {
    throw new Error('useNetwork must be used within a NetworkProvider');
  }
  return ctx;
};

export const NetworkProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [snapshot, setSnapshot] = useState<NetworkSnapshot>(getNetworkSnapshot);

  const retryConnection = useCallback(async (): Promise<boolean> => {
    setNetworkReconnecting(true);
    try {
      const ok = await apiService.checkHealth();
      if (ok) {
        reportNetworkSuccess();
        return true;
      }
      reportNetworkFailure(new Error('Network request failed'));
      return false;
    } catch (err) {
      reportNetworkFailure(err);
      return false;
    } finally {
      setNetworkReconnecting(false);
    }
  }, []);

  useEffect(() => {
    const unsub = subscribeNetworkStatus(setSnapshot);

    // Web browser online/offline listeners
    let removeWebListeners: (() => void) | null = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        reportNetworkFailure(new Error('Browser is offline'));
      }
      const handleOnline = () => {
        retryConnection();
      };
      const handleOffline = () => {
        reportNetworkFailure(new Error('Browser lost internet connection'));
      };
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      removeWebListeners = () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }

    // Re-probe if app returns to foreground while offline
    const appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active' && getNetworkSnapshot().isOffline) {
        retryConnection();
      }
    });

    return () => {
      unsub();
      if (removeWebListeners) removeWebListeners();
      appStateSub.remove();
    };
  }, [retryConnection]);

  return (
    <NetworkContext.Provider value={{ ...snapshot, retryConnection }}>
      {children}
    </NetworkContext.Provider>
  );
};
