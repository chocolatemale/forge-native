import React from 'react'
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native'
import { Dumbbell, Zap, Star } from 'lucide-react-native'
import { Colors, Radius } from '../constants/theme'
import { BODY_PART_COLORS } from '../constants/bodyParts'
import type { Exercise } from '../utils/storage'

function ImportanceStars({ value }: { value: number }) {
  return (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          size={10}
          fill={i <= value ? Colors.star : 'transparent'}
          color={i <= value ? Colors.star : 'rgba(255,255,255,0.2)'}
        />
      ))}
    </View>
  )
}

function SetBadge({ sets }: { sets: Exercise['sets'] }) {
  if (!sets) return null
  if (sets.isVariable) {
    const count = sets.variableSets?.length || 0
    return (
      <View style={[styles.badge, { backgroundColor: 'rgba(249,115,22,0.1)', borderColor: 'rgba(249,115,22,0.2)' }]}>
        <Zap size={10} color="#FDBA74" />
        <Text style={[styles.badgeText, { color: '#FDBA74' }]}>变重 {count}组</Text>
      </View>
    )
  }
  if (sets.weight !== '' || sets.reps !== '') {
    return (
      <View style={[styles.badge, { backgroundColor: 'rgba(139,92,246,0.1)', borderColor: 'rgba(139,92,246,0.2)' }]}>
        <Text style={[styles.badgeText, { color: '#C4B5FD' }]}>
          {sets.weight || '—'}kg × {sets.reps || '—'}次 × {sets.sets || 3}组
        </Text>
      </View>
    )
  }
  return null
}

interface Props {
  exercise: Exercise
  onPress?: () => void
  compact?: boolean
}

export default function ExerciseCard({ exercise, onPress, compact }: Props) {
  if (compact) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.compactCard}>
        <View style={styles.compactThumb}>
          {exercise.thumbnailUri ? (
            <Image source={{ uri: exercise.thumbnailUri }} style={styles.compactImg} />
          ) : (
            <View style={styles.compactPlaceholder}>
              <Dumbbell size={18} color="rgba(167,139,250,0.6)" />
            </View>
          )}
        </View>
        <View style={styles.compactInfo}>
          <Text style={styles.compactName} numberOfLines={1}>{exercise.name}</Text>
          <View style={styles.compactMeta}>
            {exercise.bodyParts?.slice(0, 2).map(bp => {
              const c = BODY_PART_COLORS[bp]
              return (
                <Text key={bp} style={[styles.compactBp, { color: c?.text || 'rgba(255,255,255,0.4)' }]}>
                  {bp}
                </Text>
              )
            })}
            {exercise.requiresEquipment && (
              <Text style={styles.compactEquip}>需器械</Text>
            )}
          </View>
        </View>
        <ImportanceStars value={exercise.importance || 3} />
      </TouchableOpacity>
    )
  }

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={styles.card}>
      {/* Thumbnail area */}
      <View style={styles.thumbArea}>
        {exercise.thumbnailUri ? (
          <Image source={{ uri: exercise.thumbnailUri }} style={styles.thumbImg} />
        ) : (
          <View style={styles.thumbPlaceholder}>
            <View style={styles.thumbIcon}>
              <Dumbbell size={22} color="rgba(196,181,253,0.7)" />
            </View>
            <Text style={styles.noVideo}>未上传视频</Text>
          </View>
        )}
        {exercise.requiresEquipment && (
          <View style={styles.equipBadge}>
            <Dumbbell size={9} color="#FED7AA" />
            <Text style={styles.equipText}>器械</Text>
          </View>
        )}
      </View>

      {/* Content */}
      <View style={styles.cardContent}>
        <View style={styles.cardTopRow}>
          <ImportanceStars value={exercise.importance || 3} />
          {exercise.bodyParts?.[0] && (() => {
            const bp = exercise.bodyParts[0]
            const c = BODY_PART_COLORS[bp] || {}
            return (
              <View style={[styles.bpTag, { backgroundColor: c.bg, borderColor: c.border }]}>
                <Text style={[styles.bpTagText, { color: c.text }]}>{bp}</Text>
              </View>
            )
          })()}
        </View>
        <Text style={styles.cardName} numberOfLines={1}>{exercise.name}</Text>
        <SetBadge sets={exercise.sets} />
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  starsRow: { flexDirection: 'row', gap: 2 },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: Radius.sm, paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1,
  },
  badgeText: { fontSize: 11, fontWeight: '500' },
  // Compact
  compactCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: Radius.xl, padding: 12,
  },
  compactThumb: { width: 48, height: 48, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.05)' },
  compactImg: { width: '100%', height: '100%' },
  compactPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(139,92,246,0.1)' },
  compactInfo: { flex: 1 },
  compactName: { color: '#fff', fontSize: 14, fontWeight: '600' },
  compactMeta: { flexDirection: 'row', gap: 8, marginTop: 2 },
  compactBp: { fontSize: 10, fontWeight: '500' },
  compactEquip: { fontSize: 10, color: 'rgba(249,115,22,0.7)' },
  // Full card
  card: {
    borderRadius: Radius.xxxl, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1, borderColor: Colors.border,
  },
  thumbArea: {
    width: '100%', aspectRatio: 3 / 2,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  thumbImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  thumbPlaceholder: {
    flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(15,10,30,1)',
  },
  thumbIcon: {
    width: 48, height: 48, borderRadius: Radius.xl,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(109,40,217,0.3)',
    borderWidth: 1, borderColor: 'rgba(139,92,246,0.3)',
  },
  noVideo: { color: 'rgba(255,255,255,0.25)', fontSize: 12, fontWeight: '500' },
  equipBadge: {
    position: 'absolute', top: 8, left: 8,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1, borderColor: 'rgba(249,115,22,0.3)',
    borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 4,
  },
  equipText: { color: '#FED7AA', fontSize: 10, fontWeight: '600' },
  cardContent: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, minHeight: 80, gap: 4 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bpTag: {
    borderRadius: Radius.sm, paddingHorizontal: 6, paddingVertical: 2,
    borderWidth: 1,
  },
  bpTagText: { fontSize: 10, fontWeight: '700' },
  cardName: { color: '#fff', fontSize: 14, fontWeight: '700', marginTop: 2 },
})
