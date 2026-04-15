import React, { useState, useMemo, useRef } from 'react'
import {
  View, Text, TextInput, ScrollView, TouchableOpacity, Image, StyleSheet, Alert,
  Dimensions, Animated,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  X, ChevronLeft, ChevronRight, Check, Play, Pause, Dumbbell, Zap, Trophy,
  Clock, Target, Flame,
} from 'lucide-react-native'
import { useApp } from '../../src/context/AppContext'
import { Colors, Radius, Spacing } from '../../src/constants/theme'
import { BODY_PART_COLORS } from '../../src/constants/bodyParts'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

// Per-exercise log entry
interface ExerciseLog {
  exerciseId: string
  sets: Array<{ weight: string; reps: string; done: boolean }>
}

export default function WorkoutScreen() {
  const { planId } = useLocalSearchParams<{ planId: string }>()
  const { trainingPlans, exercises, completePlan } = useApp()
  const router = useRouter()
  const insets = useSafeAreaInsets()

  const plan = trainingPlans.find(p => p.id === planId)
  const planExercises = useMemo(() => {
    if (!plan) return []
    return plan.exerciseIds
      .map(id => exercises.find(e => e.id === id))
      .filter(Boolean) as typeof exercises
  }, [plan, exercises])

  // Current exercise index
  const [currentIdx, setCurrentIdx] = useState(0)
  const [startTime] = useState(Date.now())
  const [finished, setFinished] = useState(false)

  // Initialize logs for each exercise based on their set config
  const [logs, setLogs] = useState<ExerciseLog[]>(() =>
    planExercises.map(ex => {
      const setCount = ex.sets
        ? (ex.sets.isVariable
          ? ex.sets.variableSets?.length || 3
          : Number(ex.sets.sets) || 3)
        : 3

      const sets: ExerciseLog['sets'] = []
      if (ex.sets?.isVariable && ex.sets.variableSets) {
        for (const vs of ex.sets.variableSets) {
          sets.push({
            weight: String(vs.weight || ''),
            reps: String(vs.reps || ''),
            done: false,
          })
        }
      } else {
        for (let i = 0; i < setCount; i++) {
          sets.push({
            weight: String(ex.sets?.weight || ''),
            reps: String(ex.sets?.reps || ''),
            done: false,
          })
        }
      }
      return { exerciseId: ex.id, sets }
    })
  )

  if (!plan || planExercises.length === 0) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>方案不存在或无有效动作</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>返回</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  const currentExercise = planExercises[currentIdx]
  const currentLog = logs[currentIdx]

  const updateSet = (setIdx: number, field: 'weight' | 'reps', value: string) => {
    setLogs(prev => prev.map((log, li) => {
      if (li !== currentIdx) return log
      return {
        ...log,
        sets: log.sets.map((s, si) => si === setIdx ? { ...s, [field]: value } : s),
      }
    }))
  }

  const toggleSetDone = (setIdx: number) => {
    setLogs(prev => prev.map((log, li) => {
      if (li !== currentIdx) return log
      return {
        ...log,
        sets: log.sets.map((s, si) => si === setIdx ? { ...s, done: !s.done } : s),
      }
    }))
  }

  const addSet = () => {
    setLogs(prev => prev.map((log, li) => {
      if (li !== currentIdx) return log
      const lastSet = log.sets[log.sets.length - 1]
      return {
        ...log,
        sets: [...log.sets, { weight: lastSet?.weight || '', reps: lastSet?.reps || '', done: false }],
      }
    }))
  }

  const removeSet = (setIdx: number) => {
    if (currentLog.sets.length <= 1) return
    setLogs(prev => prev.map((log, li) => {
      if (li !== currentIdx) return log
      return { ...log, sets: log.sets.filter((_, si) => si !== setIdx) }
    }))
  }

  const completedSets = currentLog?.sets.filter(s => s.done).length || 0
  const totalSets = currentLog?.sets.length || 0

  // Overall progress
  const totalAllSets = logs.reduce((sum, l) => sum + l.sets.length, 0)
  const doneAllSets = logs.reduce((sum, l) => sum + l.sets.filter(s => s.done).length, 0)
  const progress = totalAllSets > 0 ? doneAllSets / totalAllSets : 0

  const goNext = () => {
    if (currentIdx < planExercises.length - 1) {
      setCurrentIdx(i => i + 1)
    }
  }

  const goPrev = () => {
    if (currentIdx > 0) {
      setCurrentIdx(i => i - 1)
    }
  }

  const handleFinish = () => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000 / 60)
    Alert.alert(
      '完成训练',
      `本次训练用时 ${elapsed} 分钟，完成 ${doneAllSets}/${totalAllSets} 组。确认保存记录？`,
      [
        { text: '继续训练', style: 'cancel' },
        {
          text: '保存并结束',
          style: 'default',
          onPress: () => {
            const records = logs.map(log => ({
              exerciseId: log.exerciseId,
              sets: log.sets
                .filter(s => s.done)
                .map(s => ({
                  weight: parseFloat(s.weight) || 0,
                  reps: parseInt(s.reps, 10) || 0,
                })),
            }))
            completePlan(planId!, records)
            setFinished(true)
          },
        },
      ]
    )
  }

  const handleQuit = () => {
    Alert.alert(
      '退出训练',
      '当前训练进度将不会保存，确定要退出吗？',
      [
        { text: '继续训练', style: 'cancel' },
        { text: '退出', style: 'destructive', onPress: () => router.back() },
      ]
    )
  }

  // Finished summary screen
  if (finished) {
    const elapsed = Math.floor((Date.now() - startTime) / 1000 / 60)
    const totalWeight = logs.reduce((sum, log) =>
      sum + log.sets.filter(s => s.done).reduce((ss, s) =>
        ss + (parseFloat(s.weight) || 0) * (parseInt(s.reps, 10) || 0), 0
      ), 0
    )

    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={styles.summaryContent}>
          <View style={styles.summaryHero}>
            <View style={styles.summaryTrophyBg}>
              <Trophy size={48} color="#FBBF24" />
            </View>
            <Text style={styles.summaryTitle}>训练完成！</Text>
            <Text style={styles.summarySub}>{plan.name}</Text>
          </View>

          <View style={styles.summaryStats}>
            <View style={styles.summaryStatItem}>
              <Clock size={20} color="#A78BFA" />
              <Text style={styles.summaryStatValue}>{elapsed}</Text>
              <Text style={styles.summaryStatLabel}>分钟</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStatItem}>
              <Target size={20} color="#34D399" />
              <Text style={styles.summaryStatValue}>{doneAllSets}</Text>
              <Text style={styles.summaryStatLabel}>完成组数</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStatItem}>
              <Flame size={20} color="#FB923C" />
              <Text style={styles.summaryStatValue}>{Math.round(totalWeight)}</Text>
              <Text style={styles.summaryStatLabel}>总负荷 kg</Text>
            </View>
          </View>

          {/* Exercise breakdown */}
          <View style={styles.summaryBreakdown}>
            <Text style={styles.summaryBreakdownTitle}>训练详情</Text>
            {logs.map((log, i) => {
              const ex = planExercises[i]
              const doneSets = log.sets.filter(s => s.done)
              if (doneSets.length === 0) return null
              return (
                <View key={log.exerciseId} style={styles.summaryExItem}>
                  <View style={styles.summaryExHeader}>
                    <View style={styles.summaryExNum}>
                      <Text style={styles.summaryExNumText}>{i + 1}</Text>
                    </View>
                    <Text style={styles.summaryExName}>{ex.name}</Text>
                    <Text style={styles.summaryExCount}>{doneSets.length}组</Text>
                  </View>
                  <View style={styles.summarySetRows}>
                    {doneSets.map((s, si) => (
                      <View key={si} style={styles.summarySetRow}>
                        <Text style={styles.summarySetLabel}>第{si + 1}组</Text>
                        <Text style={styles.summarySetData}>
                          {parseFloat(s.weight) || 0}kg × {parseInt(s.reps, 10) || 0}次
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )
            })}
          </View>

          <TouchableOpacity onPress={() => router.back()} style={styles.summaryDoneBtn} activeOpacity={0.8}>
            <Text style={styles.summaryDoneBtnText}>返回方案列表</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    )
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleQuit} style={styles.headerBtn}>
          <X size={18} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>{plan.name}</Text>
          <Text style={styles.headerSub}>
            动作 {currentIdx + 1}/{planExercises.length}
          </Text>
        </View>
        <TouchableOpacity onPress={handleFinish} style={styles.finishBtn} activeOpacity={0.8}>
          <Check size={14} color="#fff" />
          <Text style={styles.finishBtnText}>完成</Text>
        </TouchableOpacity>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      {/* Exercise navigation dots */}
      <View style={styles.dotsRow}>
        {planExercises.map((_, i) => {
          const log = logs[i]
          const allDone = log.sets.every(s => s.done)
          const someDone = log.sets.some(s => s.done)
          return (
            <TouchableOpacity
              key={i}
              onPress={() => setCurrentIdx(i)}
              style={[
                styles.dot,
                i === currentIdx && styles.dotActive,
                allDone && styles.dotDone,
                someDone && !allDone && styles.dotPartial,
              ]}
            >
              {allDone && <Check size={8} color="#fff" />}
            </TouchableOpacity>
          )
        })}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Exercise info card */}
        <View style={styles.exerciseInfo}>
          <View style={styles.exerciseThumbRow}>
            {currentExercise.thumbnailUri ? (
              <Image source={{ uri: currentExercise.thumbnailUri }} style={styles.exerciseThumb} />
            ) : (
              <View style={styles.exercisePlaceholder}>
                <Dumbbell size={24} color="rgba(167,139,250,0.5)" />
              </View>
            )}
            <View style={styles.exerciseDetails}>
              <Text style={styles.exerciseName}>{currentExercise.name}</Text>
              <View style={styles.exerciseTags}>
                {currentExercise.bodyParts?.map(bp => {
                  const c = BODY_PART_COLORS[bp] || {}
                  return (
                    <View key={bp} style={[styles.exerciseTag, { backgroundColor: c.bg, borderColor: c.border }]}>
                      <Text style={[styles.exerciseTagText, { color: c.text }]}>{bp}</Text>
                    </View>
                  )
                })}
                {currentExercise.requiresEquipment && (
                  <View style={styles.equipTag}>
                    <Text style={styles.equipTagText}>需器械</Text>
                  </View>
                )}
              </View>
              <Text style={styles.exerciseProgress}>
                已完成 {completedSets}/{totalSets} 组
              </Text>
            </View>
          </View>
        </View>

        {/* Set logging table */}
        <View style={styles.setTable}>
          <View style={styles.setTableHeader}>
            <Text style={[styles.setColLabel, { width: 44 }]}>组别</Text>
            <Text style={[styles.setColLabel, { flex: 1 }]}>重量 (kg)</Text>
            <Text style={[styles.setColLabel, { flex: 1 }]}>次数</Text>
            <Text style={[styles.setColLabel, { width: 52 }]} />
          </View>

          {currentLog.sets.map((set, si) => (
            <View key={si} style={[styles.setRow, set.done && styles.setRowDone]}>
              <View style={styles.setNumCol}>
                <Text style={[styles.setNum, set.done && styles.setNumDone]}>{si + 1}</Text>
              </View>

              <View style={styles.setInputCol}>
                <TextInput
                  value={set.weight}
                  onChangeText={v => updateSet(si, 'weight', v)}
                  keyboardType="decimal-pad"
                  style={[styles.setInput, set.done && styles.setInputDone]}
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  placeholder="0"
                  editable={!set.done}
                />
              </View>

              <View style={styles.setInputCol}>
                <TextInput
                  value={set.reps}
                  onChangeText={v => updateSet(si, 'reps', v)}
                  keyboardType="number-pad"
                  style={[styles.setInput, set.done && styles.setInputDone]}
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  placeholder="0"
                  editable={!set.done}
                />
              </View>

              <TouchableOpacity
                onPress={() => toggleSetDone(si)}
                style={[styles.setCheckBtn, set.done && styles.setCheckBtnDone]}
                activeOpacity={0.7}
              >
                <Check size={14} color={set.done ? '#fff' : 'rgba(255,255,255,0.3)'} />
              </TouchableOpacity>
            </View>
          ))}

          <View style={styles.setActions}>
            <TouchableOpacity onPress={addSet} style={styles.addSetBtn} activeOpacity={0.7}>
              <Text style={styles.addSetText}>+ 添加一组</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Muscle groups display */}
        {currentExercise.muscleGroups && currentExercise.muscleGroups.length > 0 && (
          <View style={styles.musclesInfo}>
            <Text style={styles.musclesTitle}>目标肌肉</Text>
            <View style={styles.musclesChips}>
              {currentExercise.muscleGroups.map(mg => (
                <View key={mg} style={styles.muscleChip}>
                  <Text style={styles.muscleChipText}>{mg}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom navigation */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity
          onPress={goPrev}
          disabled={currentIdx === 0}
          style={[styles.navBtn, currentIdx === 0 && styles.navBtnDisabled]}
          activeOpacity={0.7}
        >
          <ChevronLeft size={18} color={currentIdx === 0 ? 'rgba(255,255,255,0.2)' : '#fff'} />
          <Text style={[styles.navBtnText, currentIdx === 0 && styles.navBtnTextDisabled]}>上一个</Text>
        </TouchableOpacity>

        <View style={styles.footerCenter}>
          <Text style={styles.footerProgress}>{currentIdx + 1} / {planExercises.length}</Text>
        </View>

        {currentIdx < planExercises.length - 1 ? (
          <TouchableOpacity onPress={goNext} style={styles.navBtn} activeOpacity={0.7}>
            <Text style={styles.navBtnText}>下一个</Text>
            <ChevronRight size={18} color="#fff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={handleFinish} style={styles.navFinishBtn} activeOpacity={0.8}>
            <Trophy size={14} color="#fff" />
            <Text style={styles.navFinishText}>完成训练</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  // Empty
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  emptyTitle: { color: '#fff', fontSize: 16, fontWeight: '600' },
  backButton: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: Radius.xl, backgroundColor: Colors.primary },
  backButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
  },
  headerBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  headerSub: { color: Colors.textTertiary, fontSize: 12, marginTop: 2 },
  finishBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(34,197,94,0.15)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.3)',
    borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 7,
  },
  finishBtnText: { color: 'rgba(34,197,94,0.9)', fontSize: 13, fontWeight: '700' },
  // Progress
  progressBar: {
    height: 3, backgroundColor: 'rgba(255,255,255,0.06)', marginHorizontal: Spacing.lg,
    borderRadius: 2, overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 2 },
  // Dots
  dotsRow: {
    flexDirection: 'row', justifyContent: 'center', gap: 6,
    paddingVertical: 12,
  },
  dot: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center', alignItems: 'center',
  },
  dotActive: { borderColor: Colors.primary, backgroundColor: 'rgba(139,92,246,0.2)' },
  dotDone: { backgroundColor: 'rgba(34,197,94,0.7)', borderColor: 'rgba(34,197,94,0.9)' },
  dotPartial: { borderColor: 'rgba(34,197,94,0.4)', backgroundColor: 'rgba(34,197,94,0.1)' },
  // Scroll
  scrollContent: { paddingHorizontal: Spacing.lg, paddingBottom: 24, gap: 16 },
  // Exercise info
  exerciseInfo: {
    borderRadius: Radius.xxxl, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border, padding: 16,
  },
  exerciseThumbRow: { flexDirection: 'row', gap: 14 },
  exerciseThumb: { width: 80, height: 80, borderRadius: Radius.xl },
  exercisePlaceholder: {
    width: 80, height: 80, borderRadius: Radius.xl,
    backgroundColor: 'rgba(139,92,246,0.1)', justifyContent: 'center', alignItems: 'center',
  },
  exerciseDetails: { flex: 1, gap: 6 },
  exerciseName: { color: '#fff', fontSize: 18, fontWeight: '800' },
  exerciseTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  exerciseTag: { borderRadius: Radius.sm, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1 },
  exerciseTagText: { fontSize: 10, fontWeight: '600' },
  equipTag: {
    borderRadius: Radius.sm, paddingHorizontal: 8, paddingVertical: 2,
    backgroundColor: 'rgba(249,115,22,0.1)', borderWidth: 1, borderColor: 'rgba(249,115,22,0.2)',
  },
  equipTagText: { fontSize: 10, fontWeight: '600', color: '#FDBA74' },
  exerciseProgress: { color: Colors.textTertiary, fontSize: 12, fontWeight: '500' },
  // Set table
  setTable: {
    borderRadius: Radius.xxxl, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border,
  },
  setTableHeader: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  setColLabel: { color: Colors.textMuted, fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },
  setRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)',
  },
  setRowDone: { backgroundColor: 'rgba(34,197,94,0.04)' },
  setNumCol: { width: 44, alignItems: 'center' },
  setNum: { color: 'rgba(255,255,255,0.4)', fontSize: 14, fontWeight: '700' },
  setNumDone: { color: 'rgba(34,197,94,0.7)' },
  setInputCol: { flex: 1, paddingHorizontal: 4 },
  setInput: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.lg, paddingHorizontal: 12, height: 40,
    color: '#fff', fontSize: 15, fontWeight: '600', textAlign: 'center',
  },
  setInputDone: {
    backgroundColor: 'rgba(34,197,94,0.06)',
    borderColor: 'rgba(34,197,94,0.15)',
    color: 'rgba(34,197,94,0.8)',
  },
  setCheckBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center', marginLeft: 4,
  },
  setCheckBtnDone: {
    backgroundColor: 'rgba(34,197,94,0.8)',
    borderColor: 'rgba(34,197,94,1)',
  },
  setActions: { paddingHorizontal: 16, paddingVertical: 12 },
  addSetBtn: {
    alignItems: 'center', paddingVertical: 10,
    borderRadius: Radius.lg, borderWidth: 1, borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.1)',
  },
  addSetText: { color: 'rgba(255,255,255,0.4)', fontSize: 13, fontWeight: '600' },
  // Muscles
  musclesInfo: {
    borderRadius: Radius.xl, padding: 16,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
    gap: 10,
  },
  musclesTitle: { color: Colors.textTertiary, fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  musclesChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  muscleChip: {
    borderRadius: Radius.lg, paddingHorizontal: 10, paddingVertical: 5,
    backgroundColor: 'rgba(139,92,246,0.1)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
  },
  muscleChipText: { color: '#C4B5FD', fontSize: 12, fontWeight: '600' },
  // Footer
  footer: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.md,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
  },
  navBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 16, paddingVertical: 12,
    borderRadius: Radius.xl,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: Colors.border,
  },
  navBtnDisabled: { opacity: 0.4 },
  navBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  navBtnTextDisabled: { color: 'rgba(255,255,255,0.3)' },
  navFinishBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 20, paddingVertical: 12,
    borderRadius: Radius.xl, backgroundColor: 'rgba(34,197,94,0.8)',
  },
  navFinishText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  footerCenter: { flex: 1, alignItems: 'center' },
  footerProgress: { color: Colors.textMuted, fontSize: 12, fontWeight: '600' },
  // Summary
  summaryContent: { paddingHorizontal: Spacing.xl, paddingBottom: 40, paddingTop: 60 },
  summaryHero: { alignItems: 'center', gap: 16, marginBottom: 32 },
  summaryTrophyBg: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(251,191,36,0.1)',
    borderWidth: 2, borderColor: 'rgba(251,191,36,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  summaryTitle: { color: '#fff', fontSize: 28, fontWeight: '900' },
  summarySub: { color: Colors.textTertiary, fontSize: 14 },
  summaryStats: {
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center',
    borderRadius: Radius.xxxl, padding: 20,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border,
    marginBottom: 24,
  },
  summaryStatItem: { alignItems: 'center', gap: 6 },
  summaryStatValue: { color: '#fff', fontSize: 28, fontWeight: '900' },
  summaryStatLabel: { color: Colors.textTertiary, fontSize: 12, fontWeight: '500' },
  summaryDivider: { width: 1, height: 48, backgroundColor: 'rgba(255,255,255,0.06)' },
  summaryBreakdown: {
    borderRadius: Radius.xxxl, padding: 20, gap: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border,
    marginBottom: 24,
  },
  summaryBreakdownTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  summaryExItem: { gap: 8 },
  summaryExHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryExNum: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(139,92,246,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  summaryExNumText: { color: '#C4B5FD', fontSize: 11, fontWeight: '700' },
  summaryExName: { color: '#fff', fontSize: 14, fontWeight: '600', flex: 1 },
  summaryExCount: { color: Colors.textTertiary, fontSize: 12 },
  summarySetRows: { paddingLeft: 34, gap: 4 },
  summarySetRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  summarySetLabel: { color: Colors.textMuted, fontSize: 12 },
  summarySetData: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },
  summaryDoneBtn: {
    alignItems: 'center', paddingVertical: 16,
    borderRadius: Radius.xl, backgroundColor: Colors.primary,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10,
  },
  summaryDoneBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})
