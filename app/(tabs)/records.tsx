import React, { useState, useMemo } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Modal,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  Calendar, Trophy, Trash2, Activity, Flame, TrendingUp,
  ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  Clock, Target, Dumbbell,
} from 'lucide-react-native'
import { useApp } from '../../src/context/AppContext'
import { Colors, Radius, Spacing } from '../../src/constants/theme'
import { BODY_PART_COLORS } from '../../src/constants/bodyParts'

/* ─── Helpers ──────────────────────────────────────────── */
function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
}

/* ─── Calendar Strip ───────────────────────────────────── */
function CalendarStrip({
  selected,
  onSelect,
  trainingDates,
}: {
  selected: Date
  onSelect: (d: Date) => void
  trainingDates: Set<string>
}) {
  const [weekOffset, setWeekOffset] = useState(0)
  const today = new Date()
  const dayNames = ['日', '一', '二', '三', '四', '五', '六']

  // Calculate the start of the displayed week
  const days: Date[] = useMemo(() => {
    const result: Date[] = []
    const base = new Date(today)
    base.setDate(today.getDate() + weekOffset * 7 - 3)
    for (let i = 0; i < 7; i++) {
      const d = new Date(base)
      d.setDate(base.getDate() + i)
      result.push(d)
    }
    return result
  }, [weekOffset])

  const monthLabel = useMemo(() => {
    const mid = days[3]
    return mid.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })
  }, [days])

  return (
    <View style={styles.calCard}>
      <View style={styles.calHeader}>
        <TouchableOpacity onPress={() => setWeekOffset(w => w - 1)} style={styles.calNavBtn}>
          <ChevronLeft size={16} color="rgba(255,255,255,0.5)" />
        </TouchableOpacity>
        <View style={styles.calHeaderCenter}>
          <Text style={styles.calTitle}>{monthLabel}</Text>
          {weekOffset !== 0 && (
            <TouchableOpacity onPress={() => setWeekOffset(0)} style={styles.calTodayBtn}>
              <Text style={styles.calTodayText}>今天</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity onPress={() => setWeekOffset(w => w + 1)} style={styles.calNavBtn}>
          <ChevronRight size={16} color="rgba(255,255,255,0.5)" />
        </TouchableOpacity>
      </View>
      <View style={styles.calGrid}>
        {days.map((d, i) => {
          const isToday = isSameDay(d, today)
          const isSel = isSameDay(d, selected)
          const hasTraining = trainingDates.has(dateKey(d))
          return (
            <TouchableOpacity
              key={i}
              onPress={() => onSelect(d)}
              style={[
                styles.calDay,
                isSel && styles.calDaySel,
                isToday && !isSel && styles.calDayToday,
              ]}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.calDayName,
                isSel && { color: 'rgba(255,255,255,0.8)' },
              ]}>
                {dayNames[d.getDay()]}
              </Text>
              <Text style={[
                styles.calDayNum,
                isSel && { color: '#fff' },
                isToday && !isSel && { color: Colors.primaryLight },
              ]}>
                {d.getDate()}
              </Text>
              {/* Training dot */}
              {hasTraining && (
                <View style={[
                  styles.calDot,
                  isSel && styles.calDotSel,
                ]} />
              )}
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

/* ─── Stat Card ────────────────────────────────────────── */
function StatCard({ Icon, label, value, color, bg }: {
  Icon: typeof Trophy; label: string; value: number; color: string; bg: string
}) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg }]}>
      <View style={[styles.statIcon, { backgroundColor: `${color}22` }]}>
        <Icon size={16} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

/* ─── Record Card (expandable) ─────────────────────────── */
function RecordCard({
  record,
  exercises,
  onDelete,
}: {
  record: ReturnType<typeof useApp>['trainingRecords'][0]
  exercises: ReturnType<typeof useApp>['exercises']
  onDelete: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const date = new Date(record.completedAt)

  const exerciseRecords = (record.records || []).map(r => ({
    ...r,
    exercise: exercises.find(e => e.id === r.exerciseId),
  }))

  const totalSets = exerciseRecords.reduce((sum, r) => sum + (r.sets?.length || 0), 0)
  const totalWeight = exerciseRecords.reduce((sum, r) =>
    sum + (r.sets || []).reduce((ss, s) => ss + (s.weight || 0) * (s.reps || 0), 0), 0
  )

  const handleDelete = () => {
    Alert.alert(
      '删除记录',
      '确定要删除这条训练记录吗？此操作不可撤销。',
      [
        { text: '取消', style: 'cancel' },
        { text: '删除', style: 'destructive', onPress: () => onDelete(record.id) },
      ]
    )
  }

  return (
    <View style={styles.recordCard}>
      <TouchableOpacity
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
        style={styles.recordHeader}
      >
        <View style={styles.recordIcon}>
          <Trophy size={13} color={Colors.primaryLight} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.recordDate}>
            {date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}
          </Text>
          <View style={styles.recordMetaRow}>
            <Text style={styles.recordTime}>
              {date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
            </Text>
            <Text style={styles.recordMetaDot}>·</Text>
            <Text style={styles.recordMeta}>{exerciseRecords.length}个动作</Text>
            <Text style={styles.recordMetaDot}>·</Text>
            <Text style={styles.recordMeta}>{totalSets}组</Text>
            {totalWeight > 0 && (
              <>
                <Text style={styles.recordMetaDot}>·</Text>
                <Text style={styles.recordMeta}>{Math.round(totalWeight)}kg</Text>
              </>
            )}
          </View>
        </View>
        <View style={styles.recordActions}>
          <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Trash2 size={13} color="rgba(255,255,255,0.2)" />
          </TouchableOpacity>
          {expanded ? (
            <ChevronUp size={14} color="rgba(255,255,255,0.3)" />
          ) : (
            <ChevronDown size={14} color="rgba(255,255,255,0.3)" />
          )}
        </View>
      </TouchableOpacity>

      {/* Exercise names preview (collapsed) */}
      {!expanded && exerciseRecords.length > 0 && (
        <View style={styles.recordPreview}>
          {exerciseRecords.slice(0, 4).map((r, i) => (
            <View key={i} style={styles.previewChip}>
              <Text style={styles.previewChipText}>{r.exercise?.name || '未知动作'}</Text>
            </View>
          ))}
          {exerciseRecords.length > 4 && (
            <Text style={styles.previewMore}>+{exerciseRecords.length - 4}</Text>
          )}
        </View>
      )}

      {/* Expanded detail */}
      {expanded && (
        <View style={styles.recordDetail}>
          {exerciseRecords.map((r, i) => (
            <View key={i} style={styles.detailExercise}>
              <View style={styles.detailExHeader}>
                <View style={styles.detailExNum}>
                  <Text style={styles.detailExNumText}>{i + 1}</Text>
                </View>
                <Text style={styles.detailExName}>{r.exercise?.name || '未知动作'}</Text>
                {r.exercise?.bodyParts?.[0] && (
                  <View style={[
                    styles.detailBpTag,
                    {
                      backgroundColor: BODY_PART_COLORS[r.exercise.bodyParts[0]]?.bg,
                      borderColor: BODY_PART_COLORS[r.exercise.bodyParts[0]]?.border,
                    },
                  ]}>
                    <Text style={[
                      styles.detailBpText,
                      { color: BODY_PART_COLORS[r.exercise.bodyParts[0]]?.text },
                    ]}>
                      {r.exercise.bodyParts[0]}
                    </Text>
                  </View>
                )}
              </View>
              {/* Set details */}
              <View style={styles.detailSets}>
                {(r.sets || []).map((s, si) => (
                  <View key={si} style={styles.detailSetRow}>
                    <Text style={styles.detailSetLabel}>第{si + 1}组</Text>
                    <View style={styles.detailSetValues}>
                      <Text style={styles.detailSetWeight}>{s.weight || 0}kg</Text>
                      <Text style={styles.detailSetX}>×</Text>
                      <Text style={styles.detailSetReps}>{s.reps || 0}次</Text>
                    </View>
                    <Text style={styles.detailSetVol}>{Math.round((s.weight || 0) * (s.reps || 0))}kg</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

/* ─── Main Screen ──────────────────────────────────────── */
export default function RecordsScreen() {
  const { trainingRecords, exercises, deleteRecord } = useApp()
  const insets = useSafeAreaInsets()
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [showAll, setShowAll] = useState(true)

  // Build set of dates with training
  const trainingDates = useMemo(() => {
    const dates = new Set<string>()
    for (const r of trainingRecords) {
      dates.add(dateKey(new Date(r.completedAt)))
    }
    return dates
  }, [trainingRecords])

  // Filter records by selected date or show all
  const filteredRecords = useMemo(() => {
    if (showAll) return trainingRecords
    return trainingRecords.filter(r => isSameDay(new Date(r.completedAt), selectedDate))
  }, [trainingRecords, selectedDate, showAll])

  const stats = useMemo(() => {
    const now = new Date()
    const thisWeek = trainingRecords.filter(r => {
      const diff = (now.getTime() - new Date(r.completedAt).getTime()) / (1000 * 60 * 60 * 24)
      return diff <= 7
    })
    // Calculate streak
    let streak = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    for (let i = 0; i < 365; i++) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      const key = dateKey(d)
      if (trainingDates.has(key)) {
        streak++
      } else if (i > 0) {
        break
      }
    }
    // Total volume this week
    const weeklyVolume = thisWeek.reduce((sum, r) =>
      sum + (r.records || []).reduce((es, er) =>
        es + (er.sets || []).reduce((ss, s) => ss + (s.weight || 0) * (s.reps || 0), 0), 0
      ), 0
    )
    return { total: trainingRecords.length, thisWeek: thisWeek.length, streak, weeklyVolume }
  }, [trainingRecords, trainingDates])

  const handleDateSelect = (d: Date) => {
    setSelectedDate(d)
    setShowAll(false)
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>训练记录</Text>
        <Text style={styles.pageSub}>追踪你的每一次训练</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Stats grid */}
        <View style={styles.statsGrid}>
          <StatCard Icon={Trophy} label="总训练" value={stats.total} color="#A78BFA" bg="rgba(139,92,246,0.06)" />
          <StatCard Icon={Activity} label="本周" value={stats.thisWeek} color="#34D399" bg="rgba(52,211,153,0.06)" />
          <StatCard Icon={Flame} label="连续" value={stats.streak} color="#FB923C" bg="rgba(251,146,60,0.06)" />
        </View>

        {/* Calendar */}
        <CalendarStrip
          selected={selectedDate}
          onSelect={handleDateSelect}
          trainingDates={trainingDates}
        />

        {/* Records list */}
        <View style={{ gap: 10 }}>
          <View style={styles.recordsHeader}>
            <Text style={styles.sectionHeader}>
              {showAll ? `全部记录 · ${trainingRecords.length}` : `${selectedDate.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })} · ${filteredRecords.length}条`}
            </Text>
            {!showAll && (
              <TouchableOpacity onPress={() => setShowAll(true)}>
                <Text style={styles.showAllText}>查看全部</Text>
              </TouchableOpacity>
            )}
          </View>

          {filteredRecords.length > 0 ? (
            filteredRecords.map(record => (
              <RecordCard
                key={record.id}
                record={record}
                exercises={exercises}
                onDelete={deleteRecord}
              />
            ))
          ) : (
            <View style={styles.emptyDay}>
              {showAll ? (
                <>
                  <View style={styles.emptyIcon}>
                    <TrendingUp size={32} color="rgba(167,139,250,0.4)" />
                  </View>
                  <Text style={styles.emptyTitle}>暂无训练记录</Text>
                  <Text style={styles.emptySub}>完成训练方案后{'\n'}记录会自动保存在这里</Text>
                </>
              ) : (
                <>
                  <Calendar size={24} color="rgba(255,255,255,0.15)" />
                  <Text style={styles.emptyDayText}>
                    {selectedDate.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })} 没有训练记录
                  </Text>
                </>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  pageHeader: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.lg },
  pageTitle: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  pageSub: { color: Colors.textTertiary, fontSize: 14, marginTop: 2 },
  scrollContent: { paddingHorizontal: Spacing.xl, paddingBottom: 120, gap: 16 },
  sectionHeader: {
    color: Colors.textTertiary, fontSize: 12, fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  // Stats
  statsGrid: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, borderRadius: Radius.xl, padding: 14, gap: 6 },
  statIcon: { width: 32, height: 32, borderRadius: Radius.lg, justifyContent: 'center', alignItems: 'center' },
  statValue: { color: '#fff', fontSize: 24, fontWeight: '900' },
  statLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: '500' },
  // Calendar
  calCard: {
    borderRadius: Radius.xxxl, padding: 16,
    backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: Colors.border,
  },
  calHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 12,
  },
  calHeaderCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  calNavBtn: {
    width: 32, height: 32, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  calTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  calTodayBtn: {
    borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3,
    backgroundColor: 'rgba(139,92,246,0.15)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.3)',
  },
  calTodayText: { color: '#C4B5FD', fontSize: 11, fontWeight: '600' },
  calGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  calDay: {
    alignItems: 'center', paddingVertical: 8, paddingHorizontal: 8,
    borderRadius: Radius.xl, borderWidth: 1, borderColor: 'transparent',
    minWidth: 40,
  },
  calDaySel: { backgroundColor: Colors.primary },
  calDayToday: { backgroundColor: 'rgba(139,92,246,0.1)', borderColor: 'rgba(139,92,246,0.25)' },
  calDayName: { fontSize: 10, fontWeight: '500', color: Colors.textMuted },
  calDayNum: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  calDot: {
    width: 5, height: 5, borderRadius: 2.5,
    backgroundColor: 'rgba(34,197,94,0.7)',
    marginTop: 4,
  },
  calDotSel: { backgroundColor: '#fff' },
  // Records header
  recordsHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  showAllText: { color: Colors.primaryLight, fontSize: 12, fontWeight: '600' },
  // Record card
  recordCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.xl, overflow: 'hidden',
  },
  recordHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: 14,
  },
  recordIcon: {
    width: 32, height: 32, borderRadius: Radius.lg,
    backgroundColor: 'rgba(139,92,246,0.15)', justifyContent: 'center', alignItems: 'center',
  },
  recordDate: { color: '#fff', fontSize: 14, fontWeight: '700' },
  recordMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  recordTime: { color: Colors.textTertiary, fontSize: 11 },
  recordMeta: { color: Colors.textMuted, fontSize: 11 },
  recordMetaDot: { color: Colors.textMuted, fontSize: 8 },
  recordActions: { alignItems: 'center', gap: 6 },
  deleteBtn: { padding: 4 },
  // Preview chips
  recordPreview: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6,
    paddingHorizontal: 14, paddingBottom: 12, paddingTop: 0,
  },
  previewChip: {
    borderRadius: Radius.sm, paddingHorizontal: 8, paddingVertical: 3,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  previewChipText: { color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: '500' },
  previewMore: { color: Colors.textMuted, fontSize: 11, alignSelf: 'center' },
  // Record detail expanded
  recordDetail: {
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)',
    padding: 14, gap: 16,
  },
  detailExercise: { gap: 8 },
  detailExHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailExNum: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: 'rgba(139,92,246,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  detailExNumText: { color: '#C4B5FD', fontSize: 10, fontWeight: '700' },
  detailExName: { color: '#fff', fontSize: 13, fontWeight: '700', flex: 1 },
  detailBpTag: { borderRadius: Radius.sm, paddingHorizontal: 6, paddingVertical: 1, borderWidth: 1 },
  detailBpText: { fontSize: 9, fontWeight: '600' },
  detailSets: {
    marginLeft: 30, borderRadius: Radius.lg, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  detailSetRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)',
  },
  detailSetLabel: { color: Colors.textMuted, fontSize: 11, width: 46 },
  detailSetValues: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailSetWeight: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '700' },
  detailSetX: { color: Colors.textMuted, fontSize: 11 },
  detailSetReps: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '700' },
  detailSetVol: { color: Colors.textMuted, fontSize: 11, fontWeight: '500', width: 50, textAlign: 'right' },
  // Empty states
  emptyDay: { alignItems: 'center', paddingVertical: 32, gap: 10 },
  emptyDayText: { color: Colors.textMuted, fontSize: 13 },
  emptyIcon: {
    width: 80, height: 80, borderRadius: Radius.xxxl,
    backgroundColor: 'rgba(139,92,246,0.08)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.12)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
  },
  emptyTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  emptySub: { color: Colors.textTertiary, fontSize: 14, textAlign: 'center', lineHeight: 22 },
})
