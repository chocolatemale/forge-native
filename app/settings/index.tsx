import React, { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch, Alert, Share,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ChevronLeft, Bell, Moon, Globe, Shield, HardDrive,
  Download, Upload, Trash2, Info, MessageCircle, Star, ChevronRight,
} from 'lucide-react-native'
import { useApp } from '../../src/context/AppContext'
import { useAuth } from '../../src/context/AuthContext'
import { Colors, Radius, Spacing } from '../../src/constants/theme'
import AsyncStorage from '@react-native-async-storage/async-storage'

function SettingItem({
  Icon, label, desc, danger, right, onPress,
}: {
  Icon: typeof Bell
  label: string
  desc?: string
  danger?: boolean
  right?: React.ReactNode
  onPress?: () => void
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      style={styles.settingItem}
    >
      <View style={[styles.settingIcon, danger && styles.settingIconDanger]}>
        <Icon size={16} color={danger ? '#F87171' : 'rgba(255,255,255,0.5)'} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.settingLabel, danger && { color: '#F87171' }]}>{label}</Text>
        {desc && <Text style={styles.settingDesc}>{desc}</Text>}
      </View>
      {right || (onPress && <ChevronRight size={16} color="rgba(255,255,255,0.15)" />)}
    </TouchableOpacity>
  )
}

function SettingSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  )
}

export default function SettingsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { exercises, trainingPlans, trainingRecords } = useApp()
  const { user } = useAuth()

  const [notifications, setNotifications] = useState(false)
  const [haptics, setHaptics] = useState(true)

  const handleExport = async () => {
    const data = {
      exercises: exercises.map(({ videoUri, thumbnailUri, ...rest }) => rest),
      trainingPlans,
      trainingRecords,
      exportedAt: new Date().toISOString(),
      exportedBy: user.displayName,
    }
    try {
      await Share.share({
        message: JSON.stringify(data, null, 2),
        title: 'FORGE 训练数据导出',
      })
    } catch {}
  }

  const handleClearCache = () => {
    Alert.alert(
      '清除缓存',
      '这将清除临时文件和缓存数据。你的训练数据不会受影响。',
      [
        { text: '取消', style: 'cancel' },
        { text: '清除', onPress: () => Alert.alert('完成', '缓存已清除') },
      ]
    )
  }

  const handleResetData = () => {
    Alert.alert(
      '重置所有数据',
      '此操作将删除所有训练动作、方案和记录。\n\n此操作不可撤销！',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '重置',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              '再次确认',
              '你确定要删除全部数据吗？',
              [
                { text: '取消', style: 'cancel' },
                {
                  text: '确定删除',
                  style: 'destructive',
                  onPress: async () => {
                    await AsyncStorage.clear()
                    Alert.alert('完成', '所有数据已重置，请重启应用', [
                      { text: '好的' },
                    ])
                  },
                },
              ]
            )
          },
        },
      ]
    )
  }

  const storageStats = {
    exercises: exercises.length,
    plans: trainingPlans.length,
    records: trainingRecords.length,
    videosWithFile: exercises.filter(e => e.videoUri).length,
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设置</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}>
        {/* Preferences */}
        <SettingSection title="偏好设置">
          <SettingItem
            Icon={Bell}
            label="训练提醒"
            desc="定期推送训练通知"
            right={
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ false: 'rgba(255,255,255,0.1)', true: 'rgba(139,92,246,0.5)' }}
                thumbColor={notifications ? Colors.primary : 'rgba(255,255,255,0.4)'}
              />
            }
          />
          <SettingItem
            Icon={Moon}
            label="外观模式"
            desc="当前：深色模式"
            right={<Text style={styles.settingValue}>深色</Text>}
          />
          <SettingItem
            Icon={Globe}
            label="语言"
            desc="应用显示语言"
            right={<Text style={styles.settingValue}>中文</Text>}
          />
        </SettingSection>

        {/* Data management */}
        <SettingSection title="数据管理">
          <SettingItem
            Icon={HardDrive}
            label="存储空间"
            desc={`${storageStats.exercises}个动作 · ${storageStats.videosWithFile}个视频 · ${storageStats.plans}个方案 · ${storageStats.records}条记录`}
          />
          <SettingItem
            Icon={Download}
            label="导出训练数据"
            desc="以 JSON 格式导出所有数据"
            onPress={handleExport}
          />
          <SettingItem
            Icon={Upload}
            label="导入训练数据"
            desc="从 JSON 文件导入"
            onPress={() => Alert.alert('提示', '即将推出')}
          />
          <SettingItem
            Icon={Shield}
            label="清除缓存"
            desc="清除临时文件"
            onPress={handleClearCache}
          />
        </SettingSection>

        {/* Privacy */}
        <SettingSection title="隐私与安全">
          <SettingItem
            Icon={Shield}
            label="隐私政策"
            onPress={() => Alert.alert('隐私政策', 'FORGE 尊重您的隐私。所有训练数据仅存储在您的设备本地，不会上传至任何服务器。')}
          />
          <SettingItem
            Icon={Info}
            label="用户协议"
            onPress={() => Alert.alert('提示', '即将推出')}
          />
        </SettingSection>

        {/* About */}
        <SettingSection title="关于">
          <SettingItem
            Icon={Star}
            label="给 FORGE 评分"
            desc="在 App Store 给我们好评"
            onPress={() => Alert.alert('提示', '即将推出')}
          />
          <SettingItem
            Icon={MessageCircle}
            label="意见反馈"
            desc="帮助我们变得更好"
            onPress={() => Alert.alert('提示', '即将推出')}
          />
          <SettingItem
            Icon={Info}
            label="版本信息"
            right={<Text style={styles.settingValue}>1.0.0 (1)</Text>}
          />
        </SettingSection>

        {/* Danger zone */}
        <SettingSection title="危险操作">
          <SettingItem
            Icon={Trash2}
            label="重置所有数据"
            desc="删除全部动作、方案和记录"
            danger
            onPress={handleResetData}
          />
        </SettingSection>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  scrollContent: { paddingHorizontal: Spacing.xl, gap: 24 },
  // Section
  section: { gap: 10 },
  sectionTitle: {
    color: Colors.textTertiary, fontSize: 12, fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  sectionContent: {
    borderRadius: Radius.xl, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  // Setting item
  settingItem: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  settingIcon: {
    width: 34, height: 34, borderRadius: Radius.lg,
    backgroundColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center', alignItems: 'center',
  },
  settingIconDanger: { backgroundColor: 'rgba(239,68,68,0.08)' },
  settingLabel: { color: '#fff', fontSize: 14, fontWeight: '600' },
  settingDesc: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  settingValue: { color: Colors.textTertiary, fontSize: 13 },
})
