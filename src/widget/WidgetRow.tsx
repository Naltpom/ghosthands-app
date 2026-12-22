import { homeWidgets, type WidgetName } from '../../modules/home-widgets'
import { useT } from '../lib/usePrefs'
import { ask, notify } from '../ui/dialog'
import { Row } from '../ui/SettingsList'

const NAMES: WidgetName[] = ['streak', 'song', 'week']

/** Ligne des réglages qui pose un widget (Android) ou explique comment faire ; absente des builds sans widgets. */
export function WidgetRow() {
  const { t } = useT()
  if (!homeWidgets) return null
  const add = async () => {
    if (homeWidgets?.pin) {
      const i = await ask({ title: t('widget.title'), text: t('widget.pick'), actions: NAMES.map(n => ({ label: t(`widget.${n}`), tone: 'outline' })) })
      if (i === null || homeWidgets.pin(NAMES[i])) return
    }
    void notify(t('widget.title'), t('widget.howTo'))
  }
  return <Row label={t('widget.title')} value={t('widget.hint')} onPress={add} />
}
