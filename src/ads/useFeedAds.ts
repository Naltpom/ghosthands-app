import { useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { nextSlot, slotIndex, type FeedAdPlan } from './feed'
import { loadNativeAd, type NativeAd } from './sdk'

const AHEAD = 3

/** Pubs chargées pour le fil, par place : la suivante se charge quand on en approche. */
export function useFeedAds(plan: FeedAdPlan | null, active: number, count: number) {
  const [shown, setShown] = useState<Map<number, NativeAd>>(new Map())
  const tried = useRef(new Set<number>())
  const loading = useRef(false)
  const activeRef = useRef(active)
  activeRef.current = active
  const shownRef = useRef(shown)
  shownRef.current = shown

  useEffect(() => {
    if (!plan || loading.current) return
    const n = nextSlot(tried.current)
    const at = slotIndex(plan, n, new Set(shown.keys()))
    if (at > count || at - active > AHEAD) return
    tried.current.add(n)
    loading.current = true
    void loadNativeAd(Platform.OS === 'ios' ? plan.ios : plan.android, plan.test).then(ad => {
      loading.current = false
      if (!ad) return
      if (slotIndex(plan, n, new Set(shownRef.current.keys())) <= activeRef.current + 1) return ad.destroy()
      setShown(prev => new Map(prev).set(n, ad))
    })
  }, [plan, active, count, shown])

  useEffect(() => () => { for (const ad of shownRef.current.values()) ad.destroy() }, [])
  return shown
}
