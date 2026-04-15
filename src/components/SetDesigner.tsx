import React from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import { Plus, Trash2, Zap } from 'lucide-react-native'
import { Colors, Radius } from '../constants/theme'
import type { SetData } from '../utils/storage'

function NumberField({ value, onChange, placeholder, unit, width = 64 }: {
  value: number | string
  onChange: (v: number | string) => void
  placeholder: string
  unit?: string
  width?: number
}) {
  return (
    <View style={styles.numRow}>
      <TextInput
        value={value === '' ? '' : String(value)}
        onChangeText={t => {
          if (t === '') { onChange(''); return }
          const n = Number(t)
          if (!isNaN(n)) onChange(n)
        }}
        keyboardType="numeric"
        placeholder={placeholder}
        placeholderTextColor="rgba(255,255,255,0.25)"
        style={[styles.numInput, { width }]}
      />
      {unit && <Text style={styles.unit}>{unit}</Text>}
    </View>
  )
}

const defaultSets = () => [
  { weight: '' as string | number, reps: '' as string | number, id: Date.now() },
  { weight: '' as string | number, reps: '' as string | number, id: Date.now() + 1 },
  { weight: '' as string | number, reps: '' as string | number, id: Date.now() + 2 },
]

interface Props {
  value: SetData | null
  onChange: (v: SetData | null) => void
}

export default function SetDesigner({ value, onChange }: Props) {
  const enabled = value !== null && value !== undefined
  const data: SetData = enabled ? value : {
    isVariable: false, weight: '', reps: '', sets: 3, variableSets: defaultSets(),
  }

  function toggle() {
    if (enabled) onChange(null)
    else onChange({ isVariable: false, weight: '', reps: '', sets: 3, variableSets: defaultSets() })
  }

  function update(patch: Partial<SetData>) { onChange({ ...data, ...patch }) }
  function addSet() { update({ variableSets: [...(data.variableSets || []), { weight: '', reps: '', id: Date.now() }] }) }
  function removeSet(id: number) { update({ variableSets: data.variableSets.filter(s => s.id !== id) }) }
  function updateSet(id: number, patch: Partial<{ weight: number | string; reps: number | string }>) {
    update({ variableSets: data.variableSets.map(s => s.id === id ? { ...s, ...patch } : s) })
  }

  return (
    <View style={styles.container}>
      {/* Single header with toggle */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>训练组别设计</Text>
          <Text style={styles.subtitle}>配置推荐的训练量（可选）</Text>
        </View>
        <TouchableOpacity
          onPress={toggle}
          style={[styles.toggle, enabled && styles.toggleOn]}
          activeOpacity={0.8}
        >
          <View style={[styles.toggleThumb, enabled && styles.toggleThumbOn]} />
        </TouchableOpacity>
      </View>

      {enabled && (
        <View style={styles.content}>
          {/* Mode switcher */}
          <View style={styles.modeSwitcher}>
            <TouchableOpacity
              onPress={() => update({ isVariable: false })}
              style={[styles.modeTab, !data.isVariable && styles.modeTabActive]}
              activeOpacity={0.7}
            >
              <Text style={[styles.modeText, !data.isVariable && styles.modeTextActive]}>
                标准组
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => update({ isVariable: true })}
              style={[styles.modeTab, data.isVariable && styles.modeTabVar]}
              activeOpacity={0.7}
            >
              <Zap size={12} color={data.isVariable ? '#FDBA74' : 'rgba(255,255,255,0.3)'} />
              <Text style={[styles.modeText, data.isVariable && styles.modeTextVar]}>
                变重量
              </Text>
            </TouchableOpacity>
          </View>

          {!data.isVariable ? (
            /* Standard mode */
            <View style={styles.standardCard}>
              <View style={styles.standardRow}>
                <View style={styles.fieldCol}>
                  <Text style={styles.fieldLabel}>重量</Text>
                  <NumberField value={data.weight} onChange={v => update({ weight: v })} placeholder="0" unit="kg" />
                </View>
                <Text style={styles.times}>×</Text>
                <View style={styles.fieldCol}>
                  <Text style={styles.fieldLabel}>次数</Text>
                  <NumberField value={data.reps} onChange={v => update({ reps: v })} placeholder="0" unit="次" />
                </View>
                <Text style={styles.times}>×</Text>
                <View style={styles.fieldCol}>
                  <Text style={styles.fieldLabel}>组数</Text>
                  <NumberField value={data.sets} onChange={v => update({ sets: v })} placeholder="3" unit="组" />
                </View>
              </View>
              {/* Preview */}
              {(data.weight !== '' || data.reps !== '') && (
                <View style={styles.previewRow}>
                  <Text style={styles.previewText}>
                    {data.weight || '—'} kg × {data.reps || '—'} 次 × {data.sets || 3} 组
                  </Text>
                </View>
              )}
            </View>
          ) : (
            /* Variable mode */
            <View style={styles.variableCard}>
              <Text style={styles.variableCount}>
                共 {data.variableSets?.length || 0} 组
              </Text>

              {/* Column headers */}
              <View style={styles.colHeaders}>
                <View style={{ width: 28 }} />
                <Text style={styles.colLabel}>重量 (kg)</Text>
                <Text style={[styles.colLabel, { textAlign: 'center' }]}> </Text>
                <Text style={styles.colLabel}>次数</Text>
                <View style={{ width: 28 }} />
              </View>

              {(data.variableSets || []).map((set, i) => (
                <View key={set.id} style={styles.variableSetRow}>
                  <View style={styles.setNum}>
                    <Text style={styles.setNumText}>{i + 1}</Text>
                  </View>
                  <NumberField value={set.weight} onChange={v => updateSet(set.id, { weight: v })} placeholder="0" width={56} />
                  <Text style={styles.timesSmall}>×</Text>
                  <NumberField value={set.reps} onChange={v => updateSet(set.id, { reps: v })} placeholder="0" width={56} />
                  {data.variableSets.length > 1 ? (
                    <TouchableOpacity onPress={() => removeSet(set.id)} style={styles.removeBtn}>
                      <Trash2 size={13} color="rgba(255,255,255,0.25)" />
                    </TouchableOpacity>
                  ) : <View style={{ width: 28 }} />}
                </View>
              ))}

              <TouchableOpacity onPress={addSet} style={styles.addBtn} activeOpacity={0.7}>
                <Plus size={14} color="rgba(139,92,246,0.7)" />
                <Text style={styles.addText}>添加一组</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.4)', fontSize: 14, marginTop: 2 },
  toggle: {
    width: 48, height: 26, borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', padding: 3,
  },
  toggleOn: { backgroundColor: Colors.primary },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  toggleThumbOn: { alignSelf: 'flex-end' },
  content: { gap: 12 },
  // Mode switcher
  modeSwitcher: {
    flexDirection: 'row', gap: 8,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: Radius.lg, padding: 4,
  },
  modeTab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: Radius.md,
  },
  modeTabActive: { backgroundColor: 'rgba(139,92,246,0.2)' },
  modeTabVar: { backgroundColor: 'rgba(249,115,22,0.15)' },
  modeText: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.4)' },
  modeTextActive: { color: '#C4B5FD' },
  modeTextVar: { color: '#FDBA74' },
  // Standard
  standardCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.xl, padding: 20, gap: 16,
  },
  standardRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 6 },
  fieldCol: { alignItems: 'center', gap: 6 },
  fieldLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 11, fontWeight: '500' },
  times: { color: 'rgba(255,255,255,0.15)', fontSize: 20, fontWeight: '200', paddingBottom: 6 },
  previewRow: {
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)',
    paddingTop: 12, alignItems: 'center',
  },
  previewText: { color: Colors.primaryLight, fontSize: 14, fontWeight: '700' },
  // Variable
  variableCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.xl, padding: 16, gap: 8,
  },
  variableCount: { color: 'rgba(255,255,255,0.35)', fontSize: 12, fontWeight: '500' },
  colHeaders: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 4 },
  colLabel: { color: 'rgba(255,255,255,0.2)', fontSize: 10, fontWeight: '500', flex: 1 },
  variableSetRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  setNum: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(139,92,246,0.2)',
    borderWidth: 1, borderColor: 'rgba(139,92,246,0.3)',
    justifyContent: 'center', alignItems: 'center',
  },
  setNumText: { color: '#C4B5FD', fontSize: 11, fontWeight: '700' },
  timesSmall: { color: 'rgba(255,255,255,0.15)', fontSize: 16, fontWeight: '200' },
  numRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  numInput: {
    height: 36, borderRadius: Radius.sm,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    color: '#fff', fontSize: 14, fontWeight: '600', textAlign: 'center',
  },
  unit: { color: 'rgba(255,255,255,0.35)', fontSize: 11, fontWeight: '500' },
  removeBtn: {
    width: 28, height: 28, borderRadius: Radius.sm,
    justifyContent: 'center', alignItems: 'center',
  },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: Radius.lg, paddingVertical: 12, marginTop: 4,
    borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(139,92,246,0.3)',
  },
  addText: { color: 'rgba(139,92,246,0.7)', fontSize: 14, fontWeight: '500' },
})
