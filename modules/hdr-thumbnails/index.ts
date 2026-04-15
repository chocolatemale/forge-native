import { requireNativeModule } from 'expo-modules-core'

interface ThumbnailResult {
  uri: string
  width: number
  height: number
}

interface ThumbnailOptions {
  time?: number
  quality?: number
}

const HDRThumbnails = requireNativeModule('HDRThumbnails')

export async function getThumbnailAsync(
  uri: string,
  options: ThumbnailOptions = {}
): Promise<ThumbnailResult> {
  const time = options.time ?? 500
  const quality = options.quality ?? 0.85
  return HDRThumbnails.getThumbnail(uri, time, quality)
}
