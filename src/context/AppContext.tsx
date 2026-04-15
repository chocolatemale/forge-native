import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import {
  loadState, saveState, deleteExerciseFiles,
  type AppState, type Exercise, type TrainingPlan, type TrainingRecord,
} from '../utils/storage'

interface AppContextValue {
  exercises: Exercise[]
  trainingPlans: TrainingPlan[]
  trainingRecords: TrainingRecord[]
  loading: boolean
  addExercise: (exercise: Omit<Exercise, 'id' | 'createdAt'>) => void
  deleteExercise: (id: string) => void
  updateExercise: (id: string, updates: Partial<Exercise>) => void
  addTrainingPlan: (plan: Omit<TrainingPlan, 'id' | 'createdAt' | 'completedAt'>) => void
  deleteTrainingPlan: (id: string) => void
  completePlan: (planId: string, records: TrainingRecord['records']) => void
  addRecord: (record: Omit<TrainingRecord, 'id' | 'completedAt'>) => void
  deleteRecord: (id: string) => void
  generatePlan: (options: { targetBodyParts?: string[]; requiresEquipment?: boolean | null; name?: string }) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({
    exercises: [],
    trainingPlans: [],
    trainingRecords: [],
  })
  const [loading, setLoading] = useState(true)

  // Load persisted state on mount
  useEffect(() => {
    loadState().then(s => {
      setState(s)
      setLoading(false)
    })
  }, [])

  // Persist on change (skip initial load)
  useEffect(() => {
    if (!loading) {
      saveState(state)
    }
  }, [state, loading])

  const addExercise = useCallback((exercise: Omit<Exercise, 'id' | 'createdAt'>) => {
    setState(prev => ({
      ...prev,
      exercises: [
        { ...exercise, id: Date.now().toString(), createdAt: new Date().toISOString() } as Exercise,
        ...prev.exercises,
      ],
    }))
  }, [])

  const deleteExercise = useCallback((id: string) => {
    deleteExerciseFiles(id)
    setState(prev => ({
      ...prev,
      exercises: prev.exercises.filter(e => e.id !== id),
      trainingPlans: prev.trainingPlans.map(p => ({
        ...p,
        exerciseIds: p.exerciseIds.filter(eid => eid !== id),
      })),
    }))
  }, [])

  const updateExercise = useCallback((id: string, updates: Partial<Exercise>) => {
    setState(prev => ({
      ...prev,
      exercises: prev.exercises.map(e => e.id === id ? { ...e, ...updates } : e),
    }))
  }, [])

  const addTrainingPlan = useCallback((plan: Omit<TrainingPlan, 'id' | 'createdAt' | 'completedAt'>) => {
    setState(prev => ({
      ...prev,
      trainingPlans: [
        { ...plan, id: Date.now().toString(), createdAt: new Date().toISOString(), completedAt: null } as TrainingPlan,
        ...prev.trainingPlans,
      ],
    }))
  }, [])

  const deleteTrainingPlan = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      trainingPlans: prev.trainingPlans.filter(p => p.id !== id),
    }))
  }, [])

  const completePlan = useCallback((planId: string, records: TrainingRecord['records']) => {
    const now = new Date().toISOString()
    setState(prev => ({
      ...prev,
      trainingPlans: prev.trainingPlans.map(p => p.id === planId ? { ...p, completedAt: now } : p),
      trainingRecords: [
        { id: Date.now().toString(), planId, records, completedAt: now },
        ...prev.trainingRecords,
      ],
    }))
  }, [])

  const addRecord = useCallback((record: Omit<TrainingRecord, 'id' | 'completedAt'>) => {
    setState(prev => ({
      ...prev,
      trainingRecords: [
        { ...record, id: Date.now().toString(), completedAt: new Date().toISOString() } as TrainingRecord,
        ...prev.trainingRecords,
      ],
    }))
  }, [])

  const deleteRecord = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      trainingRecords: prev.trainingRecords.filter(r => r.id !== id),
    }))
  }, [])

  const generatePlan = useCallback((options: { targetBodyParts?: string[]; requiresEquipment?: boolean | null; name?: string }) => {
    const { targetBodyParts, requiresEquipment, name } = options
    let candidates = [...state.exercises]

    if (targetBodyParts && targetBodyParts.length > 0) {
      candidates = candidates.filter(ex =>
        ex.bodyParts && ex.bodyParts.some(bp => targetBodyParts.includes(bp))
      )
    }

    if (requiresEquipment === true) {
      candidates = candidates.filter(ex => ex.requiresEquipment)
    } else if (requiresEquipment === false) {
      candidates = candidates.filter(ex => !ex.requiresEquipment)
    }

    candidates.sort((a, b) => {
      const diff = (b.importance || 3) - (a.importance || 3)
      if (diff !== 0) return diff
      return Math.random() - 0.5
    })

    addTrainingPlan({
      name: name || `训练方案 ${new Date().toLocaleDateString('zh-CN')}`,
      targetBodyParts: targetBodyParts || [],
      requiresEquipment: requiresEquipment ?? null,
      exerciseIds: candidates.map(e => e.id),
    })
  }, [state.exercises, addTrainingPlan])

  const value: AppContextValue = {
    exercises: state.exercises,
    trainingPlans: state.trainingPlans,
    trainingRecords: state.trainingRecords,
    loading,
    addExercise,
    deleteExercise,
    updateExercise,
    addTrainingPlan,
    deleteTrainingPlan,
    completePlan,
    addRecord,
    deleteRecord,
    generatePlan,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
