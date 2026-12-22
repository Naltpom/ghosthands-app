import { useLocalSearchParams } from 'expo-router'
import { useLive } from '../../social/live'
import { UserProfile } from '../../social/ui/UserProfile'

export default function UserPage() {
  const params = useLocalSearchParams<{ handle: string }>()
  return <UserProfile handle={useLive().renamed.get(params.handle)?.handle ?? params.handle} />
}
