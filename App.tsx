/**
 * Application entry. Wraps the app in:
 *   - SafeAreaProvider     (insets)
 *   - GestureHandlerRoot   (RN gesture handler)
 *   - ThemeProvider        (design tokens)
 *   - AuthProvider         (KeyAuth + AsyncStorage session)
 *   - RootNavigator        (Stack → Tab navigation)
 */
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { RootNavigator } from '@/navigation/RootNavigator';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <StatusBar style="light" />
            <RootNavigator />
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
