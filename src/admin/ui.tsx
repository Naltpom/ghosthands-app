import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LOCALES } from '../lib/i18n'
import { useT } from '../lib/usePrefs'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { colors, fonts } from '../ui/theme'
import { MOTIVES_BY_KIND, type Motive, type ReportKind } from '../social/types'
import type { Page } from './api'
import { rememberAdminMode } from './resume'

export function ExitAdmin() {
  const { t } = useT()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('admin.exit')} hitSlop={8} onPress={() => { rememberAdminMode(false); router.dismissTo('/') }}
      style={({ pressed }) => [styles.exit, pressed && { opacity: 0.7 }]}>
      <Icon name="close" size={18} color={colors.text} />
      <Text style={styles.exitText}>{t('admin.exit')}</Text>
    </Pressable>
  )
}

/** Écran d'un onglet admin : titre, sortie du mode admin, puis la liste ou le contenu. */
export function AdminScreen({ title, children, left, right }: { title: string; children: ReactNode; left?: ReactNode; right?: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.head}>
        {left}
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>{title}</Text>
        {right}
        <ExitAdmin />
      </View>
      {children}
    </SafeAreaView>
  )
}

let edits = 0
/** Une fiche membre a changé : la liste d'où l'on vient se relit au retour. */
export const memberEdited = () => { edits++ }

/** Liste paginée d'une file admin ; une action réussie retire l'élément traité. Seule la dernière demande compte (recherche,
 * filtre changés en route) ; la page suivante tient compte des éléments déjà retirés de la file. */
export function useAdminList<T extends { id: number }>(load: (offset: number) => Promise<Page<T>>) {
  const [items, setItems] = useState<T[] | null>(null)
  const [next, setNext] = useState<number | null>(null)
  const [error, setError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [loading, setLoading] = useState(false)
  const request = useRef(0)
  const dropped = useRef(0)

  const fetchFrom = useCallback(async (offset: number) => {
    const id = ++request.current
    setLoading(true)
    try {
      const page = await load(offset ? Math.max(0, offset - dropped.current) : 0)
      if (id !== request.current) return
      dropped.current = 0
      setItems(prev => (offset === 0 ? page.items : [...(prev ?? []), ...page.items.filter(x => !prev?.some(p => p.id === x.id))]))
      setNext(page.next_offset)
      setError(false)
    } catch { if (id === request.current) setError(true) } finally { if (id === request.current) setLoading(false) }
  }, [load])

  const refresh = useCallback(async () => { setRefreshing(true); await fetchFrom(0); setRefreshing(false) }, [fetchFrom])
  useEffect(() => { setItems(null); void fetchFrom(0) }, [fetchFrom])
  const seenEdits = useRef(edits)
  useFocusEffect(useCallback(() => {
    if (seenEdits.current === edits) return
    seenEdits.current = edits
    void fetchFrom(0)
  }, [fetchFrom]))

  const drop = (id: number) => { dropped.current += 1; setItems(prev => prev && prev.filter(x => x.id !== id)) }
  const replace = (item: T) => setItems(prev => prev && prev.map(x => (x.id === item.id ? item : x)))
  return { items, error, refreshing, refresh, drop, replace, more: next === null || loading ? null : () => void fetchFrom(next) }
}

export function AdminList<T extends { id: number }>({ list, render, header, dense }: {
  list: ReturnType<typeof useAdminList<T>>; render: (item: T) => ReactNode; header?: ReactNode; dense?: boolean
}) {
  const { t } = useT()
  return (
    <FlatList data={list.items ?? []} keyExtractor={x => String(x.id)} renderItem={({ item }) => <>{render(item)}</>}
      contentContainerStyle={[styles.list, dense && { gap: 6 }]} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} tintColor={colors.mute} />}
      ListHeaderComponent={<>{header}{list.error && <Text style={styles.error} accessibilityLiveRegion="polite">{t('common.error')}</Text>}</>}
      ListEmptyComponent={list.items ? <Text style={styles.empty}>{t('admin.empty')}</Text> : list.error ? undefined : <ActivityIndicator color={colors.mute} />}
      ListFooterComponent={list.more ? <Button kind="ghost" label={t('admin.more')} onPress={list.more} /> : undefined} />
  )
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
        {hint ? <Text style={adminStyles.meta}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  )
}

export function Kpis({ items }: { items: { label: string; value: string; hint?: string; ok?: boolean }[] }) {
  return (
    <View style={styles.kpis}>
      {items.map(k => (
        <View key={k.label} style={styles.kpi} accessible accessibilityLabel={`${k.label} ${k.value} ${k.hint ?? ''}`}>
          <Text style={styles.kpiLabel}>{k.label}</Text>
          <Text style={styles.kpiValue}>{k.value}</Text>
          {k.hint ? <Text style={[styles.kpiLabel, k.ok && { color: colors.free }]}>{k.hint}</Text> : null}
        </View>
      ))}
    </View>
  )
}

export function Actions({ children }: { children: ReactNode }) {
  return <View style={styles.actions}>{children}</View>
}

export function Segments<K extends string>({ value, options, onChange }: {
  value: K; options: { key: K; label: string }[]; onChange: (k: K) => void
}) {
  return (
    <View style={styles.actions} accessibilityRole="tablist">
      {options.map(o => <Button key={o.key} label={o.label} kind={o.key === value ? 'chipOn' : 'chip'} onPress={() => onChange(o.key)} />)}
    </View>
  )
}

/** Une action à la fois par carte ; échec : message d'erreur sous la carte. */
export function useAct() {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const run = async (task: () => Promise<unknown>) => {
    if (busy) return
    setBusy(true); setFailed(false)
    try { await task() } catch { setFailed(true) } finally { setBusy(false) }
  }
  return { busy, failed, run }
}

export function Failed({ show }: { show: boolean }) {
  const { t } = useT()
  return show ? <Text style={styles.error} accessibilityLiveRegion="polite">{t('common.error')}</Text> : null
}

/** « Retirer » déplie les motifs du type de contenu ; le choix d'un motif retire. */
export function RemoveWith({ kind, label, disabled, onPick }: { kind: ReportKind; label: string; disabled: boolean; onPick: (m: Motive) => void }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  if (!open) return <Button kind="chip" label={label} disabled={disabled} onPress={() => setOpen(true)} />
  return (
    <View style={{ gap: 8, width: '100%' }}>
      <Text style={adminStyles.meta}>{t('admin.motive')}</Text>
      <View style={styles.actions}>
        {MOTIVES_BY_KIND[kind].map(m => (
          <Button key={m} kind="chip" disabled={disabled} label={t(kind === 'post' && m === 'sexual' ? 'social.motive.drawing' : `social.motive.${m}`)}
            onPress={() => onPick(m)} />
        ))}
        <Button kind="ghost" label={t('common.cancel')} onPress={() => setOpen(false)} />
      </View>
    </View>
  )
}

export function useDay() {
  const { lang } = useT()
  return (iso: string | null | undefined) =>
    iso ? new Date(iso).toLocaleDateString(LOCALES[lang], { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

export const adminStyles = StyleSheet.create({
  meta: { color: colors.mute, fontSize: 13 },
  body: { color: colors.text, fontSize: 15, lineHeight: 21 },
  strong: { color: colors.strong, fontSize: 16, fontWeight: '700' },
  tag: { color: colors.bg, backgroundColor: colors.danger, fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 999, overflow: 'hidden', alignSelf: 'flex-start' },
  tagOk: { backgroundColor: colors.free },
  image: { width: '100%', aspectRatio: 1, borderRadius: 12, backgroundColor: colors.line },
})

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12 },
  title: { flex: 1, color: colors.strong, fontSize: 24, fontWeight: '700' },
  exit: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.card,
    alignSelf: 'flex-start' },
  exitText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  list: { gap: 12, paddingBottom: 40 },
  card: { gap: 10, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { color: colors.strong, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpi: { flexGrow: 1, flexBasis: '45%', gap: 4, padding: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  kpiLabel: { color: colors.mute, fontSize: 12 },
  kpiValue: { color: colors.strong, fontSize: 24, fontFamily: fonts.title },
  error: { color: colors.danger, fontSize: 14, paddingBottom: 8 },
  empty: { color: colors.mute, fontSize: 15, textAlign: 'center', paddingTop: 40 },
})
