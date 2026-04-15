import React, { useState } from 'react'
import {
  View, Text, TextInput, ScrollView, TouchableOpacity, Image, StyleSheet, Modal, Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import {
  Sparkles, Dumbbell, Check, Trash2, ChevronRight, Target, Play,
  Clock, MoreHorizontal,
} from 'lucide-react-native'
import { useApp } from '../../src/context/AppContext'
import { BODY_PARTS, BODY_PART_COLORS } from '../../src/constants/bodyParts'
import { Colors, Radius, Spacing } from '../../src/constants/theme'
import Chip from '../../src/components/Chip'
import ExerciseCard from '../../src/components/ExerciseCard'
import type { TrainingPlan, Exercise } from '../../src/utils/storage'

/* ─── Generator Panel ──────────────────────────────────── */
function GeneratorPanel() {
  const { exercises, generatePlan } = useApp()
  const [targetBodyParts, setTargetBodyParts] = useState<string[]>([])
  const [equipmentMode, setEquipmentMode] = useState<boolean | null>(null)
  const [planName, setPlanName] = useState('')
  const [expanded, setExpanded] = useState(true)

  const candidateCount = exercises.filter(ex => {
    if (targetBodyParts.length > 0 && !ex.bodyParts?.some(bp => targetBodyParts.includes(bp))) return false
    if (equipmentMode === true && !ex.requiresEquipment) return false
    if (equipmentMode === false && ex.requiresEquipment) return false
    return true
  }).length

  const handleGenerate = () => {
    if (candidateCount === 0) return
    generatePlan({
      targetBodyParts,
      requiresEquipment: equipmentMode,
      name: planName.trim() || undefined,
    })
    setTargetBodyParts([])
    setEquipmentMode(null)
    setPlanName('')
    setExpanded(false)
  }

  return (
    <View style={styles.genPanel}>
      <TouchableOpacity
        onPress={() => setExpanded(!expanded)}
        style={styles.genHeader}
        activeOpacity={0.7}
      >
        <View style={styles.genIcon}>
          <Sparkles size={18} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.genTitle}>智能方案生成</Text>
          <Text style={styles.genSub}>根据条件自动生成训练计划</Text>
        </View>
        <View style={[styles.expandArrow, expanded && styles.expandArrowUp]}>
          <ChevronRight size={16} color="rgba(255,255,255,0.4)" />
        </View>
      </TouchableOpacity>

      {expanded && exercises.length === 0 && (
        <View style={styles.genEmptyBox}>
          <Text style={styles.genEmpty}>请先在动作库中添加训练动作</Text>
        </View>
      )}

      {expanded && exercises.length > 0 && (
        <>
          <Text style={styles.sectionHeader}>目标部位</Text>
          <View style={styles.chipRow}>
            {BODY_PARTS.map(bp => {
              const sel = targetBodyParts.includes(bp)
              return (
                <Chip
                  key={bp}
                  label={bp}
                  selected={sel}
                  colors={BODY_PART_COLORS[bp]}
                  size="sm"
                  onPress={() => setTargetBodyParts(sel ? targetBodyParts.filter(b => b !== bp) : [...targetBodyParts, bp])}
                />
              )
            })}
          </View>

          <Text style={styles.sectionHeader}>器械条件</Text>
          <View style={styles.equipRow}>
            {([
              { val: null, label: '全部' },
              { val: false, label: '🤸 徒手' },
              { val: true, label: '🏋️ 器械' },
            ] as { val: boolean | null; label: string }[]).map(opt => (
              <TouchableOpacity
                key={String(opt.val)}
                onPress={() => setEquipmentMode(opt.val)}
                style={[styles.equipBtn, equipmentMode === opt.val && styles.equipBtnActive]}
                activeOpacity={0.7}
              >
                <Text style={[styles.equipText, equipmentMode === opt.val && styles.equipTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            value={planName}
            onChangeText={setPlanName}
            placeholder="方案名称（可选）"
            placeholderTextColor="rgba(255,255,255,0.3)"
            style={styles.nameInput}
          />

          <TouchableOpacity
            onPress={handleGenerate}
            disabled={candidateCount === 0}
            style={[styles.genBtn, candidateCount === 0 && styles.genBtnDisabled]}
            activeOpacity={0.8}
          >
            <Sparkles size={16} color={candidateCount > 0 ? '#fff' : 'rgba(255,255,255,0.3)'} />
            <Text style={[styles.genBtnText, candidateCount === 0 && styles.genBtnTextDisabled]}>
              生成训练方案 {candidateCount > 0 ? `(${candidateCount}个动作)` : ''}
            </Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  )
}

/* ─── Plan Card ─────────────────────────────────────────── */
function PlanCard({ plan, onDelete, onView, onStart }: {
  plan: TrainingPlan
  onDelete: (id: string) => void
  onView: (p: TrainingPlan) => void
  onStart: (p: TrainingPlan) => void
}) {
  const { exercises } = useApp()
  const planExercises = (plan.exerciseIds || [])
    .map(id => exercises.find(e => e.id === id))
    .filter(Boolean) as Exercise[]
  const bodyParts = [...new Set(planExercises.flatMap(e => e.bodyParts || []))]
  const isCompleted = !!plan.completedAt

  const handleDelete = () => {
    Alert.alert(
      '删除方案',
      `确定要删除「${plan.name}」吗？此操作不可撤销。`,
      [
        { text: '取消', style: 'cancel' },
        { text: '删除', style: 'destructive', onPress: () => onDelete(plan.id) },
      ]
    )
  }

  return (
    <View style={[styles.planCard, isCompleted && styles.planCardDone]}>
      <View style={styles.planHeader}>
        <View style={{ flex: 1 }}>
          <View style={styles.planTitleRow}>
            {isCompleted && (
              <View style={styles.checkCircle}>
                <Check size={11} color="#fff" />
              </View>
            )}
            <Text style={styles.planName} numberOfLines={1}>{plan.name}</Text>
          </View>
          <View style={styles.planMeta}>
            <View style={styles.planMetaItem}>
              <Clock size={10} color={Colors.textMuted} />
              <Text style={styles.planMetaText}>
                {new Date(plan.createdAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
              </Text>
            </View>
            <Text style={styles.planMetaDot}>·</Text>
            <Text style={styles.planMetaText}>{planExercises.length} 个动作</Text>
            {isCompleted && (
              <>
                <Text style={styles.planMetaDot}>·</Text>
                <Text style={[styles.planMetaText, { color: 'rgba(34,197,94,0.7)' }]}>已完成</Text>
              </>
            )}
          </View>
        </View>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
          <Trash2 size={14} color="rgba(255,255,255,0.25)" />
        </TouchableOpacity>
      </View>

      {/* Body part tags */}
      {bodyParts.length > 0 && (
        <View style={styles.planTags}>
          {bodyParts.slice(0, 6).map(bp => {
            const c = BODY_PART_COLORS[bp] || {}
            return (
              <View key={bp} style={[styles.planTag, { backgroundColor: c.bg, borderColor: c.border }]}>
                <Text style={[styles.planTagText, { color: c.text }]}>{bp}</Text>
              </View>
            )
          })}
        </View>
      )}

      {/* Exercise thumbnails */}
      {planExercises.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.thumbScroll}
          contentContainerStyle={{ gap: 6, paddingHorizontal: 16 }}
        >
          {planExercises.slice(0, 8).map(ex => (
            <View key={ex.id} style={styles.thumbItem}>
              {ex.thumbnailUri ? (
                <Image source={{ uri: ex.thumbnailUri }} style={styles.thumbImg} />
              ) : (
                <Dumbbell size={16} color="rgba(167,139,250,0.4)" />
              )}
            </View>
          ))}
          {planExercises.length > 8 && (
            <View style={styles.thumbItem}>
              <Text style={styles.thumbMore}>+{planExercises.length - 8}</Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* Action buttons */}
      <View style={styles.planActions}>
        <TouchableOpacity onPress={() => onView(plan)} style={styles.planViewBtn} activeOpacity={0.7}>
          <Target size={13} color={Colors.primaryLight} />
          <Text style={styles.planViewText}>查看详情</Text>
        </TouchableOpacity>
        {!isCompleted && planExercises.length > 0 && (
          <TouchableOpacity onPress={() => onStart(plan)} style={styles.planStartBtn} activeOpacity={0.8}>
            <Play size={13} color="#fff" fill="#fff" />
            <Text style={styles.planStartText}>开始训练</Text>
          </TouchableOpacity>
        )}
        {isCompleted && (
          <TouchableOpacity onPress={() => onStart(plan)} style={styles.planRedoBtn} activeOpacity={0.8}>
            <Play size={13} color="#C4B5FD" fill="#C4B5FD" />
            <Text style={styles.planRedoText}>再来一次</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

/* ─── Main Screen ──────────────────────────────────────── */
export default function PlansScreen() {
  const { trainingPlans, exercises, deleteTrainingPlan } = useApp()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [viewingPlan, setViewingPlan] = useState<TrainingPlan | null>(null)

  // Separate active and completed plans
  const activePlans = trainingPlans.filter(p => !p.completedAt)
  const completedPlans = trainingPlans.filter(p => !!p.completedAt)

  const handleStartTraining = (plan: TrainingPlan) => {
    router.push(`/workout/${plan.id}`)
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>训练方案</Text>
        <Text style={styles.pageSub}>智能生成，科学训练</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <GeneratorPanel />

        {/* Active plans */}
        {activePlans.length > 0 && (
          <View style={styles.plansList}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionHeader}>待训练 · {activePlans.length}</Text>
            </View>
            {activePlans.map(plan => (
              <PlanCard
                key={plan.id}
                plan={plan}
                onDelete={deleteTrainingPlan}
                onView={setViewingPlan}
                onStart={handleStartTraining}
              />
            ))}
          </View>
        )}

        {/* Completed plans */}
        {completedPlans.length > 0 && (
          <View style={styles.plansList}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionHeader}>已完成 · {completedPlans.length}</Text>
            </View>
            {completedPlans.map(plan => (
              <PlanCard
                key={plan.id}
                plan={plan}
                onDelete={deleteTrainingPlan}
                onView={setViewingPlan}
                onStart={handleStartTraining}
              />
            ))}
          </View>
        )}

        {trainingPlans.length === 0 && exercises.length > 0 && (
          <View style={styles.emptyPlans}>
            <Text style={{ fontSize: 30 }}>💪</Text>
            <Text style={styles.emptyPlansTitle}>还没有训练方案</Text>
            <Text style={styles.emptyPlansSub}>用上面的生成器创建第一个方案吧</Text>
          </View>
        )}
      </ScrollView>

      {/* Plan detail modal */}
      <Modal visible={!!viewingPlan} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{viewingPlan?.name}</Text>
                <Text style={styles.modalSub}>
                  {viewingPlan?.exerciseIds.filter(id => exercises.find(e => e.id === id)).length} 个动作
                  {viewingPlan?.completedAt && ' · 已完成'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setViewingPlan(null)} style={styles.modalCloseBtn}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent}>
              {viewingPlan?.exerciseIds.map((id, i) => {
                const ex = exercises.find(e => e.id === id)
                if (!ex) return null
                return (
                  <View key={id} style={styles.modalItem}>
                    <View style={styles.modalNum}>
                      <Text style={styles.modalNumText}>{i + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <ExerciseCard exercise={ex} compact />
                    </View>
                  </View>
                )
              })}
            </ScrollView>

            {/* Start training from modal */}
            {viewingPlan && !viewingPlan.completedAt && (
              <View style={styles.modalFooter}>
                <TouchableOpacity
                  onPress={() => {
                    setViewingPlan(null)
                    setTimeout(() => handleStartTraining(viewingPlan), 300)
                  }}
                  style={styles.modalStartBtn}
                  activeOpacity={0.8}
                >
                  <Play size={16} color="#fff" fill="#fff" />
                  <Text style={styles.modalStartText}>开始训练</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  pageHeader: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.lg },
  pageTitle: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  pageSub: { color: Colors.textTertiary, fontSize: 14, marginTop: 2 },
  scrollContent: { paddingHorizontal: Spacing.xl, paddingBottom: 120, gap: 20 },
  sectionHeader: {
    color: Colors.textTertiary, fontSize: 12, fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  // Generator
  genPanel: {
    borderRadius: Radius.xxxl, padding: 20, gap: 14,
    backgroundColor: 'rgba(124,58,237,0.08)',
    borderWidth: 1, borderColor: 'rgba(139,92,246,0.15)',
  },
  genHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  genIcon: {
    width: 40, height: 40, borderRadius: Radius.xl,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8,
  },
  genTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  genSub: { color: Colors.textTertiary, fontSize: 12 },
  expandArrow: { transform: [{ rotate: '90deg' }] },
  expandArrowUp: { transform: [{ rotate: '-90deg' }] },
  genEmptyBox: { paddingVertical: 8 },
  genEmpty: { color: Colors.textTertiary, fontSize: 14, textAlign: 'center', paddingVertical: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  equipRow: { flexDirection: 'row', gap: 8 },
  equipBtn: {
    flex: 1, borderRadius: Radius.lg, paddingVertical: 10, alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: Colors.border,
  },
  equipBtnActive: { backgroundColor: 'rgba(139,92,246,0.15)', borderColor: 'rgba(139,92,246,0.3)' },
  equipText: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.45)' },
  equipTextActive: { color: '#C4B5FD' },
  nameInput: {
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.xl, paddingHorizontal: 16, height: 44, color: '#fff', fontSize: 14,
  },
  genBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10,
  },
  genBtnDisabled: { backgroundColor: 'rgba(255,255,255,0.08)', shadowOpacity: 0 },
  genBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  genBtnTextDisabled: { color: 'rgba(255,255,255,0.3)' },
  // Plan card
  planCard: {
    borderRadius: Radius.xxxl, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: Colors.border,
  },
  planCardDone: {
    backgroundColor: 'rgba(34,197,94,0.04)',
    borderColor: 'rgba(34,197,94,0.15)',
  },
  planHeader: { flexDirection: 'row', padding: 16, paddingBottom: 8, gap: 8 },
  planTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkCircle: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: 'rgba(34,197,94,0.8)',
    justifyContent: 'center', alignItems: 'center',
  },
  planName: { color: '#fff', fontSize: 16, fontWeight: '700', flex: 1 },
  planMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  planMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  planMetaText: { color: Colors.textMuted, fontSize: 12 },
  planMetaDot: { color: Colors.textMuted, fontSize: 10 },
  planTags: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6,
    paddingHorizontal: 16, paddingBottom: 10,
  },
  planTag: { borderRadius: Radius.sm, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1 },
  planTagText: { fontSize: 10, fontWeight: '600' },
  deleteBtn: { width: 32, height: 32, borderRadius: Radius.lg, justifyContent: 'center', alignItems: 'center' },
  thumbScroll: { marginBottom: 8 },
  thumbItem: {
    width: 52, height: 52, borderRadius: Radius.lg, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center',
  },
  thumbImg: { width: '100%', height: '100%' },
  thumbMore: { color: Colors.textMuted, fontSize: 12, fontWeight: '700' },
  // Plan actions
  planActions: {
    flexDirection: 'row', gap: 8,
    paddingHorizontal: 16, paddingVertical: 12,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)',
  },
  planViewBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: Radius.xl,
    backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: Colors.border,
  },
  planViewText: { color: Colors.primaryLight, fontSize: 13, fontWeight: '600' },
  planStartBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 6,
  },
  planStartText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  planRedoBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: Radius.xl,
    backgroundColor: 'rgba(139,92,246,0.1)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
  },
  planRedoText: { color: '#C4B5FD', fontSize: 13, fontWeight: '600' },
  plansList: { gap: 12 },
  emptyPlans: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  emptyPlansTitle: { color: '#fff', fontSize: 14, fontWeight: '600' },
  emptyPlansSub: { color: Colors.textTertiary, fontSize: 12 },
  // Modal
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: Colors.bgElevated,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    borderWidth: 1, borderColor: Colors.borderLight,
    maxHeight: '88%',
  },
  modalHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'center', marginTop: 12, marginBottom: 8,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 12,
  },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  modalSub: { color: Colors.textTertiary, fontSize: 12, marginTop: 2 },
  modalCloseBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  modalClose: { color: 'rgba(255,255,255,0.5)', fontSize: 18 },
  modalContent: { paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
  modalItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  modalNum: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(139,92,246,0.2)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.3)',
    justifyContent: 'center', alignItems: 'center',
  },
  modalNumText: { color: '#C4B5FD', fontSize: 12, fontWeight: '700' },
  modalFooter: { paddingHorizontal: 20, paddingTop: 8 },
  modalStartBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10,
  },
  modalStartText: { color: '#fff', fontSize: 15, fontWeight: '700' },
})
