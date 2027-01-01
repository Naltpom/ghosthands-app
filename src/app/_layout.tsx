import { Stack } from 'expo-router'
import { useKeepAwake } from 'expo-keep-awake'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AdminResume } from '../admin/resume'
import { SessionProvider, useSession } from '../lib/session'
import { PushBridge } from '../push/PushBridge'
import { MoreSheetHost } from '../social/ui/MoreSheet'
import { DialogHost } from '../ui/DialogHost'
import { colors } from '../ui/theme'
import { StoreUpdate } from '../updates/StoreUpdate'
import { UpdatePrompt } from '../updates/UpdatePrompt'
import { Gates } from '../onboarding/Gates'
import { startTelemetry } from '../telemetry'
import { ScreenTracker } from '../telemetry/ScreenTracker'
import { CrashScreen } from '../telemetry/CrashScreen'
import { PendingPurchases } from '../lib/PendingPurchases'
import { lockDefault } from '../lib/orientation'
import { usePrefs } from '../lib/usePrefs'
import { WidgetBridge } from '../widget/WidgetBridge'
import '../ui/palette'

export { CrashScreen as ErrorBoundary }

/** Un lien ou un widget qui lance l'app sur un écran garde l'accueil derrière lui : Retour y ramène. */
export const unstable_settings = { anchor: '(tabs)' }

const SHEET = { presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } } as const

function RootStack() {
  const { admin } = useSession()
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
      <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="pro" options={SHEET} />
      <Stack.Screen name="onboarding" options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="handle" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
      <Stack.Screen name="game/challenge" options={SHEET} />
      <Stack.Screen name="welcome" options={SHEET} />
      <Stack.Screen name="moment" options={SHEET} />
      <Stack.Screen name="joined" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      <Stack.Screen name="feedback/index" options={SHEET} />
      <Stack.Screen name="feedback/rate" options={SHEET} />
      <Stack.Screen name="twofa" options={SHEET} />
      <Stack.Screen name="signin" options={SHEET} />
      <Stack.Screen name="compose/new" options={SHEET} />
      <Stack.Screen name="compose/import" options={SHEET} />
      <Stack.Screen name="compose/midi" options={SHEET} />
      <Stack.Screen name="compose/audio" options={SHEET} />
      <Stack.Screen name="compose/submit" options={SHEET} />
      <Stack.Protected guard={admin}>
        <Stack.Screen name="(admin)" />
      </Stack.Protected>
    </Stack>
  )
}

export default function RootLayout() {
  useEffect(() => { void lockDefault() }, [])
  useEffect(startTelemetry, [])
  useKeepAwake()
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <SessionProvider>
          <StatusBar style="light" />
          <PushBridge />
          <PendingPurchases />
          <WidgetBridge />
          <RootStack />
          <AdminResume />
          <ScreenTracker />
          <Gates />
          <MoreSheetHost />
          <DialogHost />
          <UpdatePrompt />
          <StoreUpdate />
        </SessionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
