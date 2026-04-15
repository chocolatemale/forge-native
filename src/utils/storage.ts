import AsyncStorage from '@react-native-async-storage/async-storage'
import { Paths, Directory, File } from 'expo-file-system'

const STORAGE_KEY = 'forge_app_data'

// Directory for persisted videos and thumbnails
function getVideoDir() {
  return new Directory(Paths.document, 'videos')
}

function getThumbDir() {
  return new Directory(Paths.document, 'thumbnails')
}

async function ensureDirs() {
  const videoDir = getVideoDir()
  if (!videoDir.exists) videoDir.create()
  const thumbDir = getThumbDir()
  if (!thumbDir.exists) thumbDir.create()
}

export interface SetData {
  isVariable: boolean
  weight: number | string
  reps: number | string
  sets: number | string
  variableSets: Array<{ weight: number | string; reps: number | string; id: number }>
}

export interface Exercise {
  id: string
  name: string
  videoUri: string | null
  thumbnailUri: string | null
  bodyParts: string[]
  muscleGroups: string[]
  importance: number
  requiresEquipment: boolean
  sets: SetData | null
  createdAt: string
}

export interface TrainingPlan {
  id: string
  name: string
  targetBodyParts: string[]
  requiresEquipment: boolean | null
  exerciseIds: string[]
  createdAt: string
  completedAt: string | null
}

export interface TrainingRecord {
  id: string
  planId?: string
  records: Array<{ exerciseId: string; sets: Array<{ weight: number; reps: number }> }>
  completedAt: string
}

export interface AppState {
  exercises: Exercise[]
  trainingPlans: TrainingPlan[]
  trainingRecords: TrainingRecord[]
}

const defaultState: AppState = {
  exercises: [],
  trainingPlans: [],
  trainingRecords: [],
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState
    const parsed = JSON.parse(raw) as Partial<AppState>
    return { ...defaultState, ...parsed }
  } catch {
    return defaultState
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (e) {
    console.warn('Failed to save state:', e)
  }
}

export async function saveVideoFile(sourceUri: string, id: string): Promise<string> {
  await ensureDirs()
  const ext = sourceUri.split('.').pop()?.split('?')[0] || 'mp4'
  const source = new File(sourceUri)
  const dest = new File(getVideoDir(), `${id}.${ext}`)
  source.copy(dest)
  return dest.uri
}

export async function saveThumbnailFile(sourceUri: string, id: string): Promise<string> {
  await ensureDirs()
  const source = new File(sourceUri)
  const dest = new File(getThumbDir(), `${id}.jpg`)
  source.copy(dest)
  return dest.uri
}

export async function deleteExerciseFiles(id: string): Promise<void> {
  try {
    const videoDir = getVideoDir()
    if (videoDir.exists) {
      for (const item of videoDir.list()) {
        if (item instanceof File && item.name.startsWith(id)) {
          item.delete()
        }
      }
    }
    const thumbDir = getThumbDir()
    if (thumbDir.exists) {
      for (const item of thumbDir.list()) {
        if (item instanceof File && item.name.startsWith(id)) {
          item.delete()
        }
      }
    }
  } catch {
    // silently ignore cleanup errors
  }
}
