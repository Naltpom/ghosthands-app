import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { SessionProvider } from '../lib/session'
import { PushBridge } from '../push/PushBridge'
import { colors } from '../ui/theme'

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <SessionProvider>
          <StatusBar style="light" />
          <PushBridge />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
            <Stack.Screen name="pro" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="welcome" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="compose/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="compose/import" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="compose/submit" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          </Stack>
        </SessionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
