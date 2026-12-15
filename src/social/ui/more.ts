import { Alert } from 'react-native'
import type { Translate } from '../../lib/i18n'
import { block, report } from '../api'
import type { ReportKind } from '../types'

interface Target { kind: ReportKind; id?: number; handle?: string | null }

/** Menu « Plus » d'un contenu d'un autre : signaler, et bloquer son auteur. */
export function openMoreMenu(t: Translate, target: Target, onBlocked?: () => void, onDelete?: () => void) {
  const doReport = () => Alert.alert(t('social.reportTitle'), t('social.reportText'), [
    { text: t('social.cancel'), style: 'cancel' },
    { text: t('social.report'), style: 'destructive', onPress: () => {
      report(target.kind, target.kind === 'profile' ? target.handle ?? '' : target.id ?? 0).then(() => Alert.alert(t('social.reported')), () => Alert.alert(t('common.error')))
    } },
  ])
  const handle = target.handle
  const doBlock = () => handle && Alert.alert(t('social.blockTitle', { handle }), t('social.blockText'), [
    { text: t('social.cancel'), style: 'cancel' },
    { text: t('social.block', { handle }), style: 'destructive', onPress: () => {
      block(handle).then(() => onBlocked?.(), () => Alert.alert(t('common.error')))
    } },
  ])
  Alert.alert(t('social.more'), undefined, [
    ...(onDelete ? [{ text: t('social.delete'), style: 'destructive' as const, onPress: onDelete }] : []),
    { text: t('social.report'), onPress: doReport },
    ...(handle ? [{ text: t('social.block', { handle }), style: 'destructive' as const, onPress: doBlock }] : []),
    { text: t('social.cancel'), style: 'cancel' },
  ])
}
