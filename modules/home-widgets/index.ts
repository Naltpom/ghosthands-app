import { requireOptionalNativeModule } from 'expo'

export type WidgetName = 'streak' | 'song' | 'week'

interface HomeWidgetsNative {
  setState(json: string): void
  /** Android : demande au lanceur de poser le widget ; faux s'il ne sait pas le faire. */
  pin?(name: WidgetName): boolean
}

/** Absent des builds sans widgets, qui reçoivent aussi les mises à jour à distance. */
export const homeWidgets = requireOptionalNativeModule<HomeWidgetsNative>('HomeWidgets')
