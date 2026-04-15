import React, { useState, useMemo, useEffect } from 'react'
import {
  View, Text, TextInput, ScrollView, TouchableOpacity, Image, StyleSheet, Alert,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import { getThumbnailAsync } from '../../modules/hdr-thumbnails'
import { X, Film, Star, Check, ChevronLeft, Sparkles } from 'lucide-react-native'
import { useApp } from '../../src/context/AppContext'
import { saveVideoFile, saveThumbnailFile } from '../../src/utils/storage'
import {
  BODY_PARTS, BODY_PART_COLORS, MUSCLE_BY_BODY_PART, recommendMuscles,
} from '../../src/constants/bodyParts'
import { Colors, Radius, Spacing } from '../../src/constants/theme'
import Chip from '../../src/components/Chip'
import SetDesigner from '../../src/components/SetDesigner'
import type { SetData } from '../../src/utils/storage'

const STEPS = ['基础信息', '详细设置']
const importanceLabels = ['', '基础', '普通', '重要', '很重要', '核心必练']

function StepIndicator({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
  return (
    <View style={styles.stepRow}>
      <View style={[styles.stepCircle, done && styles.stepDone, active && !done && styles.stepActive]}>
        {done ? <Check size={13} color="#fff" /> : (
          <Text style={[styles.stepNum, (active || done) && { color: '#C4B5FD' }]}>{n}</Text>
        )}
      </View>
      <Text style={[styles.stepLabel, (active || done) && { color: 'rgba(255,255,255,0.8)' }]}>{label}</Text>
    </View>
  )
}

export default function UploadScreen() {
  const { addExercise } = useApp()
  const router = useRouter()
  const insets = useSafeAreaInsets()

  const [step, setStep] = useState(0)
  const [videoUri, setVideoUri] = useState<string | null>(null)
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [bodyParts, setBodyParts] = useState<string[]>([])
  const [muscleGroups, setMuscleGroups] = useState<string[]>([])
  const [importance, setImportance] = useState(3)
  const [requiresEquipment, setRequiresEquipment] = useState<boolean | null>(null)
  const [sets, setSets] = useState<SetData | null>(null)
  const [saving, setSaving] = useState(false)

  // Auto-recommend muscles when entering step 1
  const recommended = useMemo(() => recommendMuscles(name, bodyParts), [name, bodyParts])

  // When entering muscle step, pre-select recommended ones (only once)
  const [didAutoSelect, setDidAutoSelect] = useState(false)
  useEffect(() => {
    if (step === 1 && !didAutoSelect && recommended.length > 0) {
      setMuscleGroups(prev => {
        if (prev.length > 0) return prev
        return recommended
      })
      setDidAutoSelect(true)
    }
  }, [step, didAutoSelect, recommended])

  // Categorize muscles: group by body part, recommended first
  const categorizedMuscles = useMemo(() => {
    const categories: Array<{ bodyPart: string; muscles: string[]; isRelevant: boolean }> = []
    const relevantParts = bodyParts.length > 0 ? bodyParts : BODY_PARTS as unknown as string[]
    const otherParts = (BODY_PARTS as unknown as string[]).filter(bp => !relevantParts.includes(bp))

    for (const bp of relevantParts) {
      const muscles = MUSCLE_BY_BODY_PART[bp]
      if (muscles) categories.push({ bodyPart: bp, muscles, isRelevant: true })
    }
    for (const bp of otherParts) {
      const muscles = MUSCLE_BY_BODY_PART[bp]
      if (muscles) categories.push({ bodyPart: bp, muscles, isRelevant: false })
    }
    return categories
  }, [bodyParts])

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 1,
    })
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0]
      const uri = asset.uri
      setVideoUri(uri)
      try {
        const thumb = await getThumbnailAsync(uri, { time: 500 })
        setThumbnailUri(thumb.uri)
      } catch {}
    }
  }

  const canProceed = () => {
    if (step === 0) return name.trim().length > 0 && requiresEquipment !== null
    return true
  }

  const handleSave = async () => {
    if (!name.trim()) return
    setSaving(true)
    try {
      const id = Date.now().toString()
      let savedVideoUri: string | null = null
      let savedThumbUri: string | null = null
      if (videoUri) savedVideoUri = await saveVideoFile(videoUri, id)
      if (thumbnailUri) savedThumbUri = await saveThumbnailFile(thumbnailUri, id)

      addExercise({
        name: name.trim(),
        videoUri: savedVideoUri,
        thumbnailUri: savedThumbUri,
        bodyParts,
        muscleGroups,
        importance,
        requiresEquipment: !!requiresEquipment,
        sets,
      })
      router.back()
    } catch (e) {
      Alert.alert('保存失败', String(e))
    } finally {
      setSaving(false)
    }
  }

  const next = () => {
    if (step < STEPS.length - 1) setStep(s => s + 1)
    else handleSave()
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Film size={16} color="#fff" />
          </View>
          <View>
            <Text style={styles.headerTitle}>添加动作</Text>
            <Text style={styles.headerSub}>第 {step + 1} 步，共 {STEPS.length} 步</Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <X size={18} color="rgba(255,255,255,0.5)" />
        </TouchableOpacity>
      </View>

      {/* Step indicators */}
      <View style={styles.stepsRow}>
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <StepIndicator n={i + 1} label={s} active={i === step} done={i < step} />
            {i < STEPS.length - 1 && (
              <View style={[styles.stepLine, i < step && styles.stepLineDone]} />
            )}
          </React.Fragment>
        ))}
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* STEP 0: Video + Basic Info */}
        {step === 0 && (
          <View style={styles.stepContent}>
            {/* Video section */}
            <Text style={styles.stepTitle}>上传演示视频</Text>
            <Text style={styles.stepDesc}>选择一个训练动作视频（可选）</Text>

            {!videoUri ? (
              <TouchableOpacity onPress={pickVideo} style={styles.dropZone} activeOpacity={0.7}>
                <View style={styles.dropIcon}>
                  <Film size={28} color="#C4B5FD" />
                </View>
                <Text style={styles.dropText}>点击选择视频</Text>
                <Text style={styles.dropHint}>MP4、MOV · 从相册选择</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.videoPreview}>
                {thumbnailUri && <Image source={{ uri: thumbnailUri }} style={styles.videoThumb} />}
                <TouchableOpacity
                  onPress={() => { setVideoUri(null); setThumbnailUri(null) }}
                  style={styles.removeVideo}
                >
                  <X size={14} color="#fff" />
                </TouchableOpacity>
              </View>
            )}

            {/* Divider */}
            <View style={styles.divider} />

            {/* Basic info section */}
            <Text style={styles.stepTitle}>基础信息</Text>

            <Text style={styles.sectionHeader}>动作名称 *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="例：飞鸟、坐姿划船..."
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={styles.input}
            />

            <Text style={styles.sectionHeader}>训练方位（多选）</Text>
            <View style={styles.chipGrid}>
              {BODY_PARTS.map(bp => {
                const sel = bodyParts.includes(bp)
                return (
                  <Chip
                    key={bp}
                    label={bp}
                    selected={sel}
                    colors={BODY_PART_COLORS[bp]}
                    onPress={() => setBodyParts(sel ? bodyParts.filter(b => b !== bp) : [...bodyParts, bp])}
                  />
                )
              })}
            </View>

            <Text style={styles.sectionHeader}>是否需要器械 *</Text>
            <View style={styles.equipGrid}>
              {([
                { val: false, label: '无需器械', emoji: '🤸', desc: '徒手训练', selBg: 'rgba(34,197,94,0.1)', selBorder: 'rgba(34,197,94,0.3)', checkColor: 'rgba(34,197,94,0.8)' },
                { val: true, label: '需要器械', emoji: '🏋️', desc: '哑铃/杠铃/机械', selBg: 'rgba(249,115,22,0.12)', selBorder: 'rgba(249,115,22,0.35)', checkColor: 'rgba(249,115,22,0.8)' },
              ] as const).map(opt => {
                const sel = requiresEquipment === opt.val
                return (
                  <TouchableOpacity
                    key={String(opt.val)}
                    onPress={() => setRequiresEquipment(opt.val)}
                    style={[
                      styles.equipCard,
                      sel && { backgroundColor: opt.selBg, borderColor: opt.selBorder, transform: [{ scale: 1.02 }] },
                    ]}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.equipEmoji}>{opt.emoji}</Text>
                    <Text style={[styles.equipLabel, sel && { color: '#fff' }]}>{opt.label}</Text>
                    <Text style={styles.equipDesc}>{opt.desc}</Text>
                    {sel && (
                      <View style={[styles.checkBadge, { backgroundColor: opt.checkColor }]}>
                        <Check size={11} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                )
              })}
            </View>

            <Text style={styles.sectionHeader}>重要程度</Text>
            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map(i => (
                <TouchableOpacity key={i} onPress={() => setImportance(i)} activeOpacity={0.7}>
                  <Star
                    size={28}
                    fill={i <= importance ? Colors.star : 'transparent'}
                    color={i <= importance ? Colors.star : 'rgba(255,255,255,0.2)'}
                  />
                </TouchableOpacity>
              ))}
              <Text style={styles.importanceLabel}>{importanceLabels[importance]}</Text>
            </View>
          </View>
        )}

        {/* STEP 1: Muscle groups + Training sets */}
        {step === 1 && (
          <View style={styles.stepContent}>
            {/* Muscle groups section */}
            <Text style={styles.stepTitle}>目标肌肉群</Text>
            <Text style={styles.stepDesc}>选择此动作主要锻炼的肌肉（可多选）</Text>

            {recommended.length > 0 && (
              <View style={styles.recommendBanner}>
                <Sparkles size={14} color="#C4B5FD" />
                <Text style={styles.recommendText}>
                  已根据「{name || '动作'}」和训练方位自动推荐
                </Text>
              </View>
            )}

            {categorizedMuscles.map(({ bodyPart, muscles, isRelevant }) => {
              const c = BODY_PART_COLORS[bodyPart] || {}
              return (
                <View key={bodyPart} style={styles.muscleCategory}>
                  <View style={styles.muscleCatHeader}>
                    <View style={[styles.muscleCatDot, { backgroundColor: c.text || '#C4B5FD' }]} />
                    <Text style={[styles.muscleCatTitle, { color: c.text || '#C4B5FD' }]}>
                      {bodyPart}
                    </Text>
                    {isRelevant && (
                      <View style={styles.relevantBadge}>
                        <Text style={styles.relevantText}>相关</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.muscleCatChips}>
                    {muscles.map(mg => {
                      const sel = muscleGroups.includes(mg)
                      const isRec = recommended.includes(mg)
                      return (
                        <TouchableOpacity
                          key={mg}
                          onPress={() => setMuscleGroups(sel ? muscleGroups.filter(m => m !== mg) : [...muscleGroups, mg])}
                          style={[
                            styles.muscleChip,
                            sel && styles.muscleChipSel,
                            !sel && isRec && styles.muscleChipRec,
                          ]}
                          activeOpacity={0.7}
                        >
                          <Text style={[
                            styles.muscleChipText,
                            sel && styles.muscleChipTextSel,
                          ]}>
                            {mg}
                          </Text>
                          {isRec && !sel && <Text style={styles.recDot}>✦</Text>}
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                </View>
              )
            })}

            {/* Divider */}
            <View style={styles.divider} />

            {/* Training sets section */}
            <SetDesigner value={sets} onChange={setSets} />
          </View>
        )}
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {step > 0 && (
          <TouchableOpacity onPress={() => setStep(s => s - 1)} style={styles.backBtn} activeOpacity={0.7}>
            <ChevronLeft size={16} color="rgba(255,255,255,0.7)" />
            <Text style={styles.backText}>上一步</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={next}
          disabled={!canProceed() || saving}
          style={[styles.nextBtn, (!canProceed() || saving) && styles.nextBtnDisabled]}
          activeOpacity={0.8}
        >
          {saving ? (
            <Text style={styles.nextText}>保存中…</Text>
          ) : step === STEPS.length - 1 ? (
            <>
              <Sparkles size={16} color="#fff" />
              <Text style={styles.nextText}>保存动作</Text>
            </>
          ) : (
            <Text style={styles.nextText}>下一步 · {STEPS[step + 1]}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bgElevated },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xxl, paddingVertical: Spacing.lg,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIcon: {
    width: 36, height: 36, borderRadius: Radius.xl,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  headerSub: { color: Colors.textTertiary, fontSize: 12 },
  closeBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  // Steps
  stepsRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xxl, paddingBottom: Spacing.xl, gap: 4 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepCircle: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center', alignItems: 'center',
  },
  stepActive: { backgroundColor: 'rgba(139,92,246,0.2)', borderColor: 'rgba(139,92,246,0.4)' },
  stepDone: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  stepNum: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.3)' },
  stepLabel: { fontSize: 12, fontWeight: '500', color: 'rgba(255,255,255,0.3)' },
  stepLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  stepLineDone: { backgroundColor: 'rgba(139,92,246,0.4)' },
  // Content
  scrollContent: { paddingHorizontal: Spacing.xxl, paddingBottom: 24 },
  stepContent: { gap: 16 },
  stepTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  stepDesc: { color: Colors.textTertiary, fontSize: 14, marginTop: -8 },
  sectionHeader: {
    color: Colors.textTertiary, fontSize: 12, fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 4,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.xl, paddingHorizontal: 16, height: 48, color: '#fff', fontSize: 14,
  },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  divider: {
    height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: 8,
  },
  // Video
  dropZone: {
    height: 200, borderRadius: Radius.xxxl,
    borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.02)',
    justifyContent: 'center', alignItems: 'center', gap: 12,
  },
  dropIcon: {
    width: 64, height: 64, borderRadius: Radius.xl,
    backgroundColor: 'rgba(139,92,246,0.15)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  dropText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  dropHint: { color: Colors.textMuted, fontSize: 12 },
  videoPreview: { aspectRatio: 16 / 9, borderRadius: Radius.xxxl, overflow: 'hidden', backgroundColor: '#000' },
  videoThumb: { width: '100%', height: '100%', resizeMode: 'cover' },
  removeVideo: {
    position: 'absolute', top: 12, right: 12,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center',
  },
  // Equipment — emoji style like web
  equipGrid: { flexDirection: 'row', gap: 12 },
  equipCard: {
    flex: 1, alignItems: 'center', gap: 8,
    borderRadius: Radius.xl, padding: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: Colors.border,
  },
  equipEmoji: { fontSize: 32 },
  equipLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: '700' },
  equipDesc: { color: Colors.textTertiary, fontSize: 12, textAlign: 'center' },
  checkBadge: {
    position: 'absolute', top: 10, right: 10,
    width: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  // Stars
  starRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  importanceLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 14, fontWeight: '500', marginLeft: 4 },
  // Muscles — categorized
  recommendBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(139,92,246,0.08)',
    borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
    borderRadius: Radius.lg, paddingHorizontal: 12, paddingVertical: 8,
  },
  recommendText: { color: '#C4B5FD', fontSize: 12, fontWeight: '500', flex: 1 },
  muscleCategory: { gap: 8 },
  muscleCatHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  muscleCatDot: { width: 8, height: 8, borderRadius: 4 },
  muscleCatTitle: { fontSize: 14, fontWeight: '700' },
  relevantBadge: {
    backgroundColor: 'rgba(139,92,246,0.15)',
    borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 2,
  },
  relevantText: { color: '#C4B5FD', fontSize: 10, fontWeight: '600' },
  muscleCatChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  muscleChip: {
    borderRadius: Radius.lg, paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: Colors.border,
    flexDirection: 'row', alignItems: 'center', gap: 4,
  },
  muscleChipSel: {
    backgroundColor: Colors.primaryMuted,
    borderColor: 'rgba(139,92,246,0.4)',
  },
  muscleChipRec: {
    borderColor: 'rgba(139,92,246,0.25)',
    borderStyle: 'dashed',
  },
  muscleChipText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },
  muscleChipTextSel: { color: '#C4B5FD' },
  recDot: { color: 'rgba(139,92,246,0.6)', fontSize: 10 },
  // Footer
  footer: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: Spacing.xxl, paddingTop: Spacing.lg,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 20, paddingVertical: 14,
    borderRadius: Radius.xl,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: Colors.border,
  },
  backText: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '600' },
  nextBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10,
  },
  nextBtnDisabled: { backgroundColor: 'rgba(255,255,255,0.08)', shadowOpacity: 0 },
  nextText: { color: '#fff', fontSize: 14, fontWeight: '700' },
})
