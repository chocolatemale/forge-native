import React from 'react'
import { TouchableOpacity, Text, StyleSheet } from 'react-native'
import { Colors, Radius } from '../constants/theme'

interface Props {
  label: string
  selected?: boolean
  onPress?: () => void
  colors?: { bg: string; border: string; text: string }
  size?: 'sm' | 'md'
}

export default function Chip({ label, selected = false, onPress, colors, size = 'md' }: Props) {
  const bg = selected ? (colors?.bg || Colors.primaryMuted) : 'rgba(255,255,255,0.04)'
  const border = selected ? (colors?.border || 'rgba(139,92,246,0.3)') : Colors.border
  const textColor = selected ? (colors?.text || Colors.primaryLight) : 'rgba(255,255,255,0.45)'

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={[
        styles.chip,
        size === 'sm' && styles.chipSm,
        { backgroundColor: bg, borderColor: border },
      ]}
    >
      <Text style={[styles.text, size === 'sm' && styles.textSm, { color: textColor }]}>
        {label}
      </Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
  },
  chipSm: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  textSm: {
    fontSize: 11,
  },
})
