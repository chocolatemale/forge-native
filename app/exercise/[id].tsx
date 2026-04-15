import React, { useState, useRef, useMemo } from 'react'
import {
  View, Text, TextInput, ScrollView, TouchableOpacity, Image, StyleSheet, Alert, Modal,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import { getThumbnailAsync } from '../../modules/hdr-thumbnails'
import {
  ChevronLeft, MoreHorizontal, Pencil, Trash2, Star, Dumbbell, Zap, X, Camera,
} from 'lucide-react-native'
import { useApp } from '../../src/context/AppContext'
import { saveVideoFile, saveThumbnailFile } from '../../src/utils/storage'
import { BODY_PARTS, MUSCLE_GROUPS, BODY_PART_COLORS } from '../../src/constants/bodyParts'
import { Colors, Radius, Spacing } from '../../src/constants/theme'
import Chip from '../../src/components/Chip'
import StarRating from '../../src/components/StarRating'
import SetDesigner from '../../src/components/SetDesigner'
import VideoPlayer from '../../src/components/VideoPlayer'
import type { SetData, Exercise } from '../../src/utils/storage'

const importanceLabels = ['', '基础', '普通', '重要', '很重要', '核心必练']

function SetBlock({ sets }: { sets: Exercise['sets'] }) {
  if (!sets) return null
  if (sets.isVariable && sets.variableSets?.length > 0) {
    return (
      <View style={{ gap: 8 }}>
        {sets.variableSets.map((s, i) => (
          <View key={s.id || i} style={styles.varSetRow}>
            <View style={styles.varSetNum}>
              <Text style={styles.varSetNumText}>{i + 1}</Text>
            </View>
            <Text style={styles.varSetText}>
              {s.weight || '—'} <Text style={styles.varSetUnit}>kg</Text>
              {' × '}
              {s.reps || '—'} <Text style={styles.varSetUnit}>次</Text>
            </Text>
          </View>
        ))}
      </View>
    )
  }
  return (
    <View style={styles.stdSetCard}>
      <View style={styles.stdSetRow}>
        {[
          { val: sets.weight, unit: 'kg', label: '重量' },
          { val: sets.reps, unit: '次', label: '次数' },
          { val: sets.sets || 3, unit: '组', label: '组数' },
        ].map(({ val, unit, label }, i) => (
          <React.Fragment key={label}>
            {i > 0 && <Text style={styles.stdSetTimes}>×</Text>}
            <View style={styles.stdSetItem}>
              <Text style={styles.stdSetValue}>{val || '—'}</Text>
              <Text style={styles.stdSetLabel}>{unit} · {label}</Text>
            </View>
          </React.Fragment>
        ))}
      </View>
    </View>
  )
}

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { exercises, updateExercise, deleteExercise } = useApp()
  const router = useRouter()
  const insets = useSafeAreaInsets()

  const exercise = useMemo(() => exercises.find(e => e.id === id), [exercises, id])

  const [menuOpen, setMenuOpen] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<Partial<Exercise> | null>(null)

  if (!exercise) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text style={{ color: '#fff', textAlign: 'center', marginTop: 100 }}>动作不存在</Text>
      </View>
    )
  }

  const startEdit = () => {
    setEditData({
      name: exercise.name,
      importance: exercise.importance,
      requiresEquipment: exercise.requiresEquipment,
      bodyParts: [...(exercise.bodyParts || [])],
      muscleGroups: [...(exercise.muscleGroups || [])],
      sets: exercise.sets,
      videoUri: exercise.videoUri,
      thumbnailUri: exercise.thumbnailUri,
    })
    setIsEditing(true)
    setMenuOpen(false)
  }

  const cancelEdit = () => { setIsEditing(false); setEditData(null) }

  const saveEdit = async () => {
    if (!editData) return
    // If video changed, persist new files
    let finalVideoUri = editData.videoUri
    let finalThumbUri = editData.thumbnailUri
    if (editData.videoUri && editData.videoUri !== exercise.videoUri) {
      finalVideoUri = await saveVideoFile(editData.videoUri, exercise.id)
    }
    if (editData.thumbnailUri && editData.thumbnailUri !== exercise.thumbnailUri) {
      finalThumbUri = await saveThumbnailFile(editData.thumbnailUri, exercise.id)
    }
    updateExercise(exercise.id, { ...editData, videoUri: finalVideoUri, thumbnailUri: finalThumbUri })
    setIsEditing(false)
    setEditData(null)
  }

  const patch = (key: string, val: any) => {
    setEditData(d => d ? { ...d, [key]: val } : d)
  }

  const pickNewVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 1,
    })
    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri
      patch('videoUri', uri)
      try {
        const thumb = await getThumbnailAsync(uri, { time: 500 })
        patch('thumbnailUri', thumb.uri)
      } catch {}
    }
  }

  const handleDelete = () => {
    deleteExercise(exercise.id)
    router.back()
  }

  const ed = editData

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        {isEditing ? (
          <>
            <TouchableOpacity onPress={cancelEdit} style={styles.headerBtn}>
              <X size={16} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
            <Text style={styles.headerCenter}>编辑动作</Text>
            <TouchableOpacity onPress={saveEdit} style={styles.saveBtn} activeOpacity={0.8}>
              <Text style={styles.saveBtnText}>保存</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
              <ChevronLeft size={18} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
            <View style={{ flex: 1 }} />
            <TouchableOpacity onPress={() => setMenuOpen(m => !m)} style={styles.headerBtn}>
              <MoreHorizontal size={18} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Dropdown menu */}
      {menuOpen && !isEditing && (
        <>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setMenuOpen(false)} />
          <View style={styles.menuDropdown}>
            <TouchableOpacity onPress={startEdit} style={styles.menuItem}>
              <Pencil size={13} color="#fff" />
              <Text style={styles.menuItemText}>编辑动作</Text>
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity onPress={() => { setMenuOpen(false); setShowDeleteConfirm(true) }} style={styles.menuItem}>
              <Trash2 size={13} color="#F87171" />
              <Text style={[styles.menuItemText, { color: '#F87171' }]}>删除动作</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Name */}
        {isEditing ? (
          <TextInput
            value={ed?.name || ''}
            onChangeText={v => patch('name', v)}
            style={styles.editName}
            placeholder="动作名称"
            placeholderTextColor="rgba(255,255,255,0.3)"
            autoFocus
          />
        ) : (
          <View>
            <Text style={styles.name}>{exercise.name}</Text>
            <View style={styles.nameRow}>
              <StarRating value={exercise.importance || 3} />
              <Text style={styles.importanceLabel}>{importanceLabels[exercise.importance || 3]}</Text>
            </View>
          </View>
        )}

        {/* Importance — edit */}
        {isEditing && (
          <View style={{ gap: 8 }}>
            <Text style={styles.sectionHeader}>重要程度</Text>
            <View style={styles.starEditRow}>
              <StarRating value={ed?.importance || 3} onChange={v => patch('importance', v)} size={26} gap={8} />
              <Text style={styles.importanceLabel}>{importanceLabels[ed?.importance || 3]}</Text>
            </View>
          </View>
        )}

        {/* Equipment */}
        {isEditing ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.sectionHeader}>器械要求</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([
                { val: false, label: '无需器械', c: Colors.equipment.no },
                { val: true, label: '需要器械', c: Colors.equipment.yes },
              ] as const).map(opt => {
                const sel = ed?.requiresEquipment === opt.val
                return (
                  <TouchableOpacity
                    key={String(opt.val)}
                    onPress={() => patch('requiresEquipment', opt.val)}
                    style={[styles.equipChip, sel && { backgroundColor: opt.c.bg, borderColor: opt.c.border }]}
                    activeOpacity={0.7}
                  >
                    <Dumbbell size={14} color={sel ? opt.c.text : 'rgba(255,255,255,0.4)'} />
                    <Text style={[styles.equipChipText, sel && { color: opt.c.text }]}>{opt.label}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
        ) : (
          <View style={styles.chipRow}>
            <View style={[styles.metaChip, exercise.requiresEquipment ? styles.metaEquipYes : styles.metaEquipNo]}>
              <Dumbbell size={11} color={exercise.requiresEquipment ? '#FDBA74' : '#6EE7B7'} />
              <Text style={{ color: exercise.requiresEquipment ? '#FDBA74' : '#6EE7B7', fontSize: 12, fontWeight: '600' }}>
                {exercise.requiresEquipment ? '需要器械' : '无需器械'}
              </Text>
            </View>
            {(exercise.bodyParts || []).map(bp => {
              const c = BODY_PART_COLORS[bp] || {}
              return (
                <View key={bp} style={[styles.metaChip, { backgroundColor: c.bg, borderColor: c.border }]}>
                  <Text style={{ color: c.text, fontSize: 12, fontWeight: '600' }}>{bp}</Text>
                </View>
              )
            })}
          </View>
        )}

        {/* Body parts — edit */}
        {isEditing && (
          <View style={{ gap: 8 }}>
            <Text style={styles.sectionHeader}>训练方位</Text>
            <View style={styles.chipWrap}>
              {BODY_PARTS.map(bp => {
                const sel = (ed?.bodyParts || []).includes(bp)
                return (
                  <Chip
                    key={bp}
                    label={bp}
                    selected={sel}
                    colors={BODY_PART_COLORS[bp]}
                    onPress={() => patch('bodyParts', sel ? (ed?.bodyParts || []).filter(b => b !== bp) : [...(ed?.bodyParts || []), bp])}
                  />
                )
              })}
            </View>
          </View>
        )}

        {/* Video */}
        {isEditing ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.sectionHeader}>演示视频</Text>
            <TouchableOpacity onPress={pickNewVideo} style={styles.videoEditWrap} activeOpacity={0.7}>
              {ed?.thumbnailUri ? (
                <Image source={{ uri: ed.thumbnailUri }} style={styles.videoEditThumb} />
              ) : (
                <View style={styles.videoEditPlaceholder}>
                  <Dumbbell size={32} color="rgba(139,92,246,0.4)" />
                </View>
              )}
              <View style={styles.videoEditOverlay}>
                <View style={styles.cameraCircle}>
                  <Camera size={20} color="#C4B5FD" />
                </View>
                <Text style={styles.videoEditHint}>点击替换视频</Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : exercise.videoUri ? (
          <VideoPlayer uri={exercise.videoUri} />
        ) : (
          <View style={styles.noVideoCard}>
            <View style={styles.noVideoIcon}>
              <Dumbbell size={24} color="rgba(196,181,253,0.7)" />
            </View>
            <Text style={styles.noVideoText}>未上传演示视频</Text>
          </View>
        )}

        {!isEditing && <View style={styles.divider} />}

        {/* Muscle groups */}
        {isEditing ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.sectionHeader}>目标肌肉群</Text>
            <View style={styles.chipWrap}>
              {MUSCLE_GROUPS.map(mg => {
                const sel = (ed?.muscleGroups || []).includes(mg)
                return (
                  <Chip
                    key={mg}
                    label={mg}
                    selected={sel}
                    size="sm"
                    onPress={() => patch('muscleGroups', sel ? (ed?.muscleGroups || []).filter(m => m !== mg) : [...(ed?.muscleGroups || []), mg])}
                  />
                )
              })}
            </View>
          </View>
        ) : (exercise.muscleGroups?.length ?? 0) > 0 ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.sectionHeader}>目标肌肉群</Text>
            <View style={styles.chipWrap}>
              {exercise.muscleGroups!.map(mg => (
                <View key={mg} style={styles.muscleTag}>
                  <View style={styles.muscleDot} />
                  <Text style={styles.muscleText}>{mg}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Sets */}
        {isEditing ? (
          <SetDesigner value={(ed?.sets as SetData) || null} onChange={v => patch('sets', v)} />
        ) : exercise.sets ? (
          <View style={{ gap: 10 }}>
            <View style={styles.setHeader}>
              <Text style={styles.sectionHeader}>训练组别</Text>
              {exercise.sets.isVariable && (
                <View style={styles.varBadge}>
                  <Zap size={9} color="#FDBA74" />
                  <Text style={styles.varBadgeText}>变重量</Text>
                </View>
              )}
            </View>
            <SetBlock sets={exercise.sets} />
          </View>
        ) : (
          <View style={styles.noSetsCard}>
            <Text style={styles.noSetsText}>暂未配置训练组别</Text>
          </View>
        )}

        {!isEditing && (
          <Text style={styles.createdAt}>
            添加于 {new Date(exercise.createdAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}
          </Text>
        )}
      </ScrollView>

      {/* Delete confirm modal */}
      <Modal visible={showDeleteConfirm} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.deleteSheet}>
            <Text style={styles.deleteTitle}>删除「{exercise.name}」？</Text>
            <Text style={styles.deleteDesc}>此操作不可撤销，动作将从所有训练方案中移除。</Text>
            <View style={styles.deleteActions}>
              <TouchableOpacity onPress={() => setShowDeleteConfirm(false)} style={styles.cancelBtn} activeOpacity={0.7}>
                <Text style={styles.cancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDelete} style={styles.confirmDeleteBtn} activeOpacity={0.8}>
                <Text style={styles.confirmDeleteText}>确认删除</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  headerBtn: {
    width: 36, height: 36, borderRadius: Radius.lg,
    backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  headerCenter: { color: '#fff', fontSize: 14, fontWeight: '700' },
  saveBtn: {
    height: 36, paddingHorizontal: 16, borderRadius: Radius.lg,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  // Menu
  menuDropdown: {
    position: 'absolute', right: Spacing.lg, top: 80, zIndex: 20,
    backgroundColor: Colors.bgSheet, borderRadius: Radius.xl,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 6, minWidth: 140,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16,
    elevation: 10,
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  menuItemText: { color: '#fff', fontSize: 14, fontWeight: '500' },
  menuDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginHorizontal: 12, marginVertical: 2 },
  // Content
  scrollContent: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl, paddingBottom: 48, gap: 20 },
  name: { color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  importanceLabel: { color: Colors.textMuted, fontSize: 12 },
  editName: {
    color: '#fff', fontSize: 24, fontWeight: '900',
    borderBottomWidth: 2, borderBottomColor: 'rgba(139,92,246,0.5)', paddingBottom: 4,
  },
  starEditRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionHeader: {
    color: Colors.textTertiary, fontSize: 12, fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metaChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: Radius.lg, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1,
  },
  metaEquipYes: { backgroundColor: 'rgba(249,115,22,0.1)', borderColor: 'rgba(249,115,22,0.2)' },
  metaEquipNo: { backgroundColor: 'rgba(52,211,153,0.08)', borderColor: 'rgba(52,211,153,0.18)' },
  equipChip: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: Radius.xl, paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: Colors.border,
  },
  equipChipText: { color: 'rgba(255,255,255,0.4)', fontSize: 14, fontWeight: '600' },
  // Video
  videoEditWrap: {
    width: '100%', aspectRatio: 16 / 9, borderRadius: Radius.xl, overflow: 'hidden', backgroundColor: '#000',
  },
  videoEditThumb: { width: '100%', height: '100%', resizeMode: 'contain' },
  videoEditPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(139,92,246,0.05)' },
  videoEditOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', gap: 8,
  },
  cameraCircle: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(139,92,246,0.3)', borderWidth: 2, borderColor: 'rgba(139,92,246,0.5)',
    justifyContent: 'center', alignItems: 'center',
  },
  videoEditHint: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },
  noVideoCard: {
    width: '100%', aspectRatio: 16 / 9, borderRadius: Radius.xl,
    backgroundColor: 'rgba(15,10,30,1)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.12)',
    justifyContent: 'center', alignItems: 'center', gap: 12,
  },
  noVideoIcon: {
    width: 56, height: 56, borderRadius: Radius.xl,
    backgroundColor: 'rgba(109,40,217,0.35)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.3)',
    justifyContent: 'center', alignItems: 'center',
  },
  noVideoText: { color: Colors.textMuted, fontSize: 12, fontWeight: '500' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)' },
  // Muscles
  muscleTag: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: Radius.lg, paddingHorizontal: 12, paddingVertical: 6,
    backgroundColor: 'rgba(139,92,246,0.08)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.14)',
  },
  muscleDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#A78BFA' },
  muscleText: { color: 'rgba(196,181,253,0.8)', fontSize: 12, fontWeight: '600' },
  // Sets
  setHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  varBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(249,115,22,0.12)', borderWidth: 1, borderColor: 'rgba(249,115,22,0.2)',
    borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 2,
  },
  varBadgeText: { color: '#FDBA74', fontSize: 10, fontWeight: '700' },
  varSetRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(249,115,22,0.06)', borderWidth: 1, borderColor: 'rgba(249,115,22,0.12)',
    borderRadius: Radius.xl, paddingHorizontal: 16, paddingVertical: 10,
  },
  varSetNum: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(249,115,22,0.15)', borderWidth: 1, borderColor: 'rgba(249,115,22,0.25)',
    justifyContent: 'center', alignItems: 'center',
  },
  varSetNumText: { color: '#FDBA74', fontSize: 12, fontWeight: '700' },
  varSetText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  varSetUnit: { color: 'rgba(255,255,255,0.3)' },
  stdSetCard: {
    borderRadius: Radius.xl, padding: 20,
    backgroundColor: 'rgba(139,92,246,0.06)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.12)',
  },
  stdSetRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  stdSetTimes: { color: 'rgba(255,255,255,0.1)', fontSize: 20, fontWeight: '200' },
  stdSetItem: { alignItems: 'center', gap: 2 },
  stdSetValue: { color: '#fff', fontSize: 30, fontWeight: '900' },
  stdSetLabel: { color: Colors.textMuted, fontSize: 12, fontWeight: '500' },
  noSetsCard: {
    borderRadius: Radius.xl, paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.border,
  },
  noSetsText: { color: Colors.textMuted, fontSize: 14 },
  createdAt: { color: 'rgba(255,255,255,0.18)', fontSize: 12, textAlign: 'center', marginTop: 8 },
  // Delete modal
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  deleteSheet: {
    backgroundColor: Colors.bgSheet, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingBottom: 32, gap: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  deleteTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  deleteDesc: { color: 'rgba(255,255,255,0.45)', fontSize: 14 },
  deleteActions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  cancelBtn: {
    flex: 1, paddingVertical: 14, borderRadius: Radius.xl, alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)',
  },
  cancelText: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '700' },
  confirmDeleteBtn: {
    flex: 1, paddingVertical: 14, borderRadius: Radius.xl, alignItems: 'center',
    backgroundColor: Colors.danger,
    shadowColor: '#DC2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
  },
  confirmDeleteText: { color: '#fff', fontSize: 14, fontWeight: '700' },
})
