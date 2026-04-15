import React, { useState, useMemo } from 'react'
import {
  View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, FlatList,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Search, SlidersHorizontal, Dumbbell, X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useApp } from '../../src/context/AppContext'
import { BODY_PARTS, BODY_PART_COLORS } from '../../src/constants/bodyParts'
import { Colors, Radius, Spacing } from '../../src/constants/theme'
import ExerciseCard from '../../src/components/ExerciseCard'
import Chip from '../../src/components/Chip'

export default function LibraryScreen() {
  const { exercises, loading } = useApp()
  const router = useRouter()
  const insets = useSafeAreaInsets()

  const [search, setSearch] = useState('')
  const [filterBodyPart, setFilterBodyPart] = useState<string[]>([])
  const [filterEquipment, setFilterEquipment] = useState<boolean | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const filtered = useMemo(() => {
    let result = exercises
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(ex =>
        ex.name.toLowerCase().includes(q) ||
        ex.muscleGroups?.some(m => m.includes(q)) ||
        ex.bodyParts?.some(b => b.includes(q))
      )
    }
    if (filterBodyPart.length > 0) {
      result = result.filter(ex =>
        ex.bodyParts?.some(bp => filterBodyPart.includes(bp))
      )
    }
    if (filterEquipment !== null) {
      result = result.filter(ex => ex.requiresEquipment === filterEquipment)
    }
    return result
  }, [exercises, search, filterBodyPart, filterEquipment])

  const hasFilters = filterBodyPart.length > 0 || filterEquipment !== null

  if (loading) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    )
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>动作库</Text>
            <Text style={styles.subtitle}>
              {exercises.length > 0 ? `${exercises.length} 个专属动作` : '构建你的专属训练动作库'}
            </Text>
          </View>
        </View>

        {/* Search */}
        {exercises.length > 0 && (
          <View style={styles.searchWrap}>
            <Search size={16} color="rgba(255,255,255,0.3)" style={styles.searchIcon} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="搜索动作、肌肉群..."
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={styles.searchInput}
            />
            {search !== '' && (
              <TouchableOpacity onPress={() => setSearch('')} style={styles.clearBtn}>
                <X size={14} color="rgba(255,255,255,0.4)" />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Body part filters */}
        {exercises.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterContent}>
            <TouchableOpacity
              onPress={() => setShowFilters(!showFilters)}
              style={[styles.filterChip, (showFilters || hasFilters) && styles.filterChipActive]}
              activeOpacity={0.7}
            >
              <SlidersHorizontal size={11} color={(showFilters || hasFilters) ? '#C4B5FD' : 'rgba(255,255,255,0.5)'} />
              <Text style={[styles.filterText, (showFilters || hasFilters) && styles.filterTextActive]}>筛选</Text>
            </TouchableOpacity>
            {BODY_PARTS.map(bp => {
              const sel = filterBodyPart.includes(bp)
              const c = BODY_PART_COLORS[bp]
              return (
                <Chip
                  key={bp}
                  label={bp}
                  selected={sel}
                  colors={c}
                  size="sm"
                  onPress={() => setFilterBodyPart(sel ? filterBodyPart.filter(b => b !== bp) : [...filterBodyPart, bp])}
                />
              )
            })}
          </ScrollView>
        )}

        {/* Equipment filter */}
        {showFilters && exercises.length > 0 && (
          <View style={styles.equipPanel}>
            <Text style={styles.sectionHeader}>器械要求</Text>
            <View style={styles.equipRow}>
              {[
                { val: null as boolean | null, label: '全部' },
                { val: false as boolean | null, label: '无需器械' },
                { val: true as boolean | null, label: '需要器械' },
              ].map(opt => (
                <TouchableOpacity
                  key={String(opt.val)}
                  onPress={() => setFilterEquipment(opt.val)}
                  style={[styles.equipBtn, filterEquipment === opt.val && styles.equipBtnActive]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.equipBtnText, filterEquipment === opt.val && styles.equipBtnTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {hasFilters && (
              <TouchableOpacity onPress={() => { setFilterBodyPart([]); setFilterEquipment(null) }}>
                <Text style={styles.clearFilters}>清除所有筛选</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Content */}
      {exercises.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Dumbbell size={44} color="rgba(167,139,250,0.7)" />
          </View>
          <Text style={styles.emptyTitle}>动作库为空</Text>
          <Text style={styles.emptySubtitle}>上传你的第一个训练动作{'\n'}开始构建专属动作库</Text>
          <TouchableOpacity
            onPress={() => router.push('/upload')}
            style={styles.emptyBtn}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyBtnText}>+ 上传第一个动作</Text>
          </TouchableOpacity>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Search size={36} color="rgba(255,255,255,0.1)" />
          <Text style={styles.noResultTitle}>无匹配结果</Text>
          <Text style={styles.noResultSub}>尝试调整搜索词或筛选条件</Text>
        </View>
      ) : viewMode === 'grid' ? (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          numColumns={2}
          contentContainerStyle={styles.gridContainer}
          columnWrapperStyle={styles.gridRow}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <ExerciseCard
                exercise={item}
                onPress={() => router.push(`/exercise/${item.id}`)}
              />
            </View>
          )}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <ExerciseCard
              exercise={item}
              onPress={() => router.push(`/exercise/${item.id}`)}
              compact
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: Colors.textTertiary, fontSize: 14 },
  header: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.lg, gap: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  subtitle: { color: Colors.textTertiary, fontSize: 14, marginTop: 2 },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.xl, paddingHorizontal: 14, height: 44,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, color: '#fff', fontSize: 14 },
  clearBtn: { padding: 4 },
  filterScroll: { marginHorizontal: -Spacing.xl },
  filterContent: { paddingHorizontal: Spacing.xl, gap: 8 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  filterChipActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: 'rgba(139,92,246,0.3)',
  },
  filterText: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },
  filterTextActive: { color: '#C4B5FD' },
  equipPanel: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.xl, padding: 16, gap: 12,
  },
  sectionHeader: { color: Colors.textTertiary, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  equipRow: { flexDirection: 'row', gap: 8 },
  equipBtn: {
    borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: Colors.border,
  },
  equipBtnActive: { backgroundColor: 'rgba(249,115,22,0.15)', borderColor: 'rgba(249,115,22,0.35)' },
  equipBtnText: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },
  equipBtnTextActive: { color: '#FDBA74' },
  clearFilters: { color: 'rgba(239,68,68,0.7)', fontSize: 12, fontWeight: '500' },
  // Empty
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 12 },
  emptyIcon: {
    width: 112, height: 112, borderRadius: 28,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(109,40,217,0.15)',
    borderWidth: 1, borderColor: 'rgba(139,92,246,0.25)',
    marginBottom: 12,
  },
  emptyTitle: { color: '#fff', fontSize: 24, fontWeight: '900' },
  emptySubtitle: { color: Colors.textTertiary, fontSize: 14, textAlign: 'center', lineHeight: 22 },
  emptyBtn: {
    paddingHorizontal: 32, paddingVertical: 16, borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45, shadowRadius: 12, elevation: 6,
    marginTop: 8,
  },
  emptyBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  noResultTitle: { color: '#fff', fontSize: 16, fontWeight: '600' },
  noResultSub: { color: Colors.textTertiary, fontSize: 14 },
  gridContainer: { paddingHorizontal: Spacing.xl, paddingBottom: 120, gap: 12 },
  gridRow: { gap: 12 },
  gridItem: { flex: 1 },
  listContainer: { paddingHorizontal: Spacing.xl, paddingBottom: 120 },
})
