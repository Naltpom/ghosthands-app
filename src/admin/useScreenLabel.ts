import { useT } from '../lib/usePrefs'
import { screenBase } from './insights'

export function useScreenLabel() {
  const { t } = useT()
  return (name: string) => {
    const base = screenBase(name)
    return base ? t(`admin.screen.${base}`) : name
  }
}
