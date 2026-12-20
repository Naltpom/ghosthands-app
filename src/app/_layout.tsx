import { Stack } from 'expo-router'
import { useKeepAwake } from 'expo-keep-awake'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { SessionProvider, useSession } from '../lib/session'
import { PushBridge } from '../push/PushBridge'
import { MoreSheetHost } from '../social/ui/MoreSheet'
import { colors } from '../ui/theme'
import { StoreUpdate } from '../updates/StoreUpdate'
import { UpdateBanner } from '../updates/UpdateBanner'
import { Gates } from '../onboarding/Gates'
import { startTelemetry } from '../telemetry'
import { CrashScreen } from '../telemetry/CrashScreen'
import { lockDefault } from '../lib/orientation'
import { usePrefs } from '../lib/usePrefs'
import { applyPalette } from '../ui/palette'

export { CrashScreen as ErrorBoundary }

function RootStack() {
  const { admin } = useSession()
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
      <Stack.Screen name="me" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="pro" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="onboarding" options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="handle" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
      <Stack.Screen name="game/challenge" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="welcome" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="twofa" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="signin" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="compose/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="compose/import" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="compose/midi" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="compose/audio" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="compose/submit" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Protected guard={admin}>
      <Stack.Screen name="(admin)" />
      </Stack.Protected>
    </Stack>
  )
}

export default function RootLayout() {
  const { colorBlind } = usePrefs()
  useEffect(() => { void lockDefault() }, [])
  useEffect(() => { applyPalette(colorBlind) }, [colorBlind])
  useEffect(startTelemetry, [])
  useKeepAwake()
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <SessionProvider>
          <StatusBar style="light" />
          <PushBridge />
          <RootStack />
          <Gates />
          <MoreSheetHost />
          <UpdateBanner />
          <StoreUpdate />
        </SessionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
