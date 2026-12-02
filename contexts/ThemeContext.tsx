import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';

export type FontSize = 'small' | 'medium' | 'large';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeColors {
  primary: string;
  secondary: string;
  onPrimary: string;
  background: string;
  surface: string;
  text: string;
  textPrimary: string;
  textSecondary: string;
  placeholder: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  statusSuccessBg: string;
  statusWarningBg: string;
  statusErrorBg: string;
  statusInfoBg: string;
  chartGrid: string;
  cardBackground: string;
  modalOverlay: string;
  inputBackground: string;
  tabBar: string;
  card: string;
}

const lightColors: ThemeColors = {
  primary: '#007AFF',
  secondary: '#5856D6',
  onPrimary: '#FFFFFF',
  background: '#F2F2F7',
  surface: '#FFFFFF',
  text: '#111827',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  placeholder: '#9CA3AF',
  border: '#D1D5DB',
  success: '#16A34A',
  warning: '#D97706',
  error: '#DC2626',
  info: '#0284C7',
  statusSuccessBg: 'rgba(22, 163, 74, 0.12)',
  statusWarningBg: 'rgba(217, 119, 6, 0.14)',
  statusErrorBg: 'rgba(220, 38, 38, 0.12)',
  statusInfoBg: 'rgba(2, 132, 199, 0.12)',
  chartGrid: 'rgba(17, 24, 39, 0.12)',
  cardBackground: '#FFFFFF',
  modalOverlay: 'rgba(0, 0, 0, 0.5)',
  inputBackground: '#F9FAFB',
  tabBar: '#FFFFFF',
  card: '#FFFFFF',
};

const darkColors: ThemeColors = {
  primary: '#0A84FF',
  secondary: '#5E5CE6',
  onPrimary: '#FFFFFF',
  background: '#0B0F19',
  surface: '#161B26',
  text: '#F9FAFB',
  textPrimary: '#F9FAFB',
  textSecondary: '#9CA3AF',
  placeholder: '#6B7280',
  border: '#2D3748',
  success: '#30D158',
  warning: '#FF9F0A',
  error: '#FF453A',
  info: '#64D2FF',
  statusSuccessBg: 'rgba(48, 209, 88, 0.18)',
  statusWarningBg: 'rgba(255, 159, 10, 0.18)',
  statusErrorBg: 'rgba(255, 69, 58, 0.18)',
  statusInfoBg: 'rgba(100, 210, 255, 0.18)',
  chartGrid: 'rgba(249, 250, 251, 0.18)',
  cardBackground: '#1E2533',
  modalOverlay: 'rgba(0, 0, 0, 0.72)',
  inputBackground: '#1E2533',
  tabBar: '#121722',
  card: '#161B26',
};

export const fontSizes = {
  small: 14,
  medium: 16,
  large: 18,
};

interface ThemeContextType {
  colors: ThemeColors;
  fontSize: FontSize;
  themeMode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setFontSize: (size: FontSize) => void;
  toggleTheme: () => void; // Add toggleTheme to the types
  resetSettings: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [fontSize, setFontSizeState] = useState<FontSize>('medium');

  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemColorScheme === 'dark');
  const colors = isDark ? darkColors : lightColors;

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('theme_mode');
      const savedFontSize = await AsyncStorage.getItem('font_size');

      if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
        setThemeModeState(savedTheme);
      }
      if (savedFontSize === 'small' || savedFontSize === 'medium' || savedFontSize === 'large') {
        setFontSizeState(savedFontSize);
      }
    } catch (error) {
      console.error('Error loading theme settings:', error);
    }
  };

  const setThemeMode = async (mode: ThemeMode) => {
    try {
      await AsyncStorage.setItem('theme_mode', mode);
      setThemeModeState(mode);
    } catch (error) {
      console.error('Error saving theme mode:', error);
    }
  };

  const toggleTheme = async () => {
    const newMode = themeMode === 'light' ? 'dark' : 'light';
    await setThemeMode(newMode); // Use setThemeMode to update the theme
  };

  const setFontSize = async (size: FontSize) => {
    try {
      await AsyncStorage.setItem('font_size', size);
      setFontSizeState(size);
    } catch (error) {
      console.error('Error saving font size:', error);
    }
  };

  const resetSettings = async () => {
    try {
      await AsyncStorage.multiRemove(['theme_mode', 'font_size']);
      setThemeModeState('system');
      setFontSizeState('medium');
    } catch (error) {
      console.error('Error resetting settings:', error);
    }
  };

  const value: ThemeContextType = useMemo(
    () => ({
      colors,
      fontSize,
      themeMode,
      isDark,
      setThemeMode,
      setFontSize,
      toggleTheme,
      resetSettings,
    }),
    [colors, fontSize, themeMode, isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};