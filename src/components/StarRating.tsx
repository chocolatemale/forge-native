import React from 'react'
import { View, TouchableOpacity, StyleSheet } from 'react-native'
import { Star } from 'lucide-react-native'
import { Colors } from '../constants/theme'

interface Props {
  value: number
  onChange?: (v: number) => void
  size?: number
  gap?: number
}

export default function StarRating({ value, onChange, size = 13, gap = 4 }: Props) {
  return (
    <View style={[styles.row, { gap }]}>
      {[1, 2, 3, 4, 5].map(i => {
        const filled = i <= value
        const icon = (
          <Star
            key={i}
            size={size}
            fill={filled ? Colors.star : 'transparent'}
            color={filled ? Colors.star : 'rgba(255,255,255,0.2)'}
          />
        )
        if (onChange) {
          return (
            <TouchableOpacity key={i} onPress={() => onChange(i)} activeOpacity={0.7}>
              {icon}
            </TouchableOpacity>
          )
        }
        return <View key={i}>{icon}</View>
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
})
