import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../lib/api'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { colors } from '../ui/theme'
import { getTodo, unlock, type Todo } from './api'
import { rememberAdminMode } from './resume'
import { ExitAdmin } from './ui'

const TodoContext = createContext<{ todo: Todo | null; refresh: () => void }>({ todo: null, refresh: () => {} })

export const useTodo = () => useContext(TodoContext)

/** Le mode admin s'ouvre si l'API l'accepte : sinon le second facteur de cet appareil est demandé une fois. */
export function AdminGate({ children }: { children: ReactNode }) {
  const [todo, setTodo] = useState<Todo | null>(null)
  const [state, setState] = useState<'loading' | 'open' | 'locked' | 'setup' | 'error'>('loading')

  const refresh = useCallback(() => {
    getTodo().then(d => { setTodo(d); setState('open') }, e => {
      const code = e instanceof ApiError ? e.message : ''
      setState(s => (code === 'twofa_session_required' ? 'locked' : code === 'twofa_setup_required' ? 'setup' : s === 'open' ? s : 'error'))
    })
  }, [])
  useEffect(refresh, [refresh])
  useEffect(() => rememberAdminMode(true), [])

  if (state === 'open') return <TodoContext.Provider value={{ todo, refresh }}>{children}</TodoContext.Provider>
  return (
    <SafeAreaView style={styles.screen}>
      <ExitAdmin />
      {state === 'loading' ? <ActivityIndicator color={colors.mute} /> : <Unlock state={state} onDone={refresh} />}
    </SafeAreaView>
  )
}

function Unlock({ state, onDone }: { state: 'locked' | 'setup' | 'error'; onDone: () => void }) {
  const { t } = useT()
  const [code, setCode] = useState('')
  const [kind, setKind] = useState<'totp' | 'recovery'>('totp')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (state !== 'locked') {
    return <Text style={styles.text}>{t(state === 'setup' ? 'admin.setup2fa' : 'common.error')}</Text>
  }
  const submit = async () => {
    setBusy(true); setError(null)
    try { await unlock(code.trim(), kind); onDone() } catch (e) {
      const msg = e instanceof ApiError ? e.message : ''
      setError(t(msg === 'wrong_code' ? 'admin.wrongCode' : msg === 'twofa_setup_required' ? 'admin.setup2fa' : 'common.error'))
    } finally { setBusy(false) }
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.form}>
      <Text style={styles.title} accessibilityRole="header">{t('admin.unlockTitle')}</Text>
      <Text style={styles.text}>{t('admin.unlockText')}</Text>
      <Field label={t('admin.code')} value={code} onChangeText={setCode} autoFocus textContentType="oneTimeCode"
        keyboardType={kind === 'totp' ? 'number-pad' : 'default'} maxLength={40} onSubmitEditing={() => void submit()} />
      {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
      <Button label={t(busy ? 'common.wait' : 'admin.unlock')} disabled={busy || code.trim().length < 6} onPress={() => void submit()} />
      <Button kind="ghost" label={t(kind === 'totp' ? 'admin.recovery' : 'admin.useTotp')}
        onPress={() => { setKind(k => (k === 'totp' ? 'recovery' : 'totp')); setCode('') }} />
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 24 },
  form: { gap: 14 },
  title: { color: colors.strong, fontSize: 22, fontWeight: '700' },
  text: { color: colors.mute, fontSize: 15, lineHeight: 21 },
  error: { color: colors.danger, fontSize: 14 },
})
