import { AudioManager, AudioRecorder, FileDirectory, FileFormat, FilePreset } from 'react-native-audio-api'

/** Enregistrement au micro dans un fichier M4A mono du cache, envoyé ensuite à la transcription. */
export async function startRecording(): Promise<AudioRecorder | 'denied'> {
  if ((await AudioManager.requestRecordingPermissions()) !== 'Granted') return 'denied'
  AudioManager.setSystemOptions({ ios: { category: 'playAndRecord', options: ['defaultToSpeaker', 'allowBluetoothA2DP'] } })
  await AudioManager.setAudioSessionActivity(true)
  const recorder = new AudioRecorder()
  recorder.enableFileOutput({ format: FileFormat.M4A, preset: FilePreset.High, channelCount: 1, directory: FileDirectory.Cache,
    fileName: `recording_${Date.now()}` })
  const started = await recorder.start()
  if (started.status === 'error') throw new Error(started.message)
  return recorder
}

export async function stopRecording(recorder: AudioRecorder): Promise<{ uri: string; seconds: number } | null> {
  const done = await recorder.stop()
  AudioManager.setSystemOptions({ ios: { category: 'playback' } })
  if (done.status === 'error' || !done.paths.length) return null
  const path = done.paths[0]
  return { uri: path.startsWith('file://') ? path : `file://${path}`, seconds: done.duration }
}
