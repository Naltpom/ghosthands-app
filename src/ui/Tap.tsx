import { Pressable, type GestureResponderEvent, type PressableProps } from 'react-native'
import { useOnce } from './useOnce'

/** Pressable dont l'action asynchrone ne part qu'une fois à la fois (voir useOnce). */
export function Tap({ onPress, ...props }: Omit<PressableProps, 'onPress'> & { onPress?: (e: GestureResponderEvent) => unknown }) {
  const { once } = useOnce()
  return <Pressable {...props} onPress={onPress && once(onPress)} />
}
