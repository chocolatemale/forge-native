import React, { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, Image, TextInput,
  StyleSheet, Alert, Platform, ActivityIndicator,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  Camera, Edit3, Settings, ChevronRight, LogOut,
  Trophy, Dumbbell, ClipboardList, BarChart3,
  Shield, Star, Download, Flame, Target, Calendar,
} from 'lucide-react-native'
import { useApp } from '../../src/context/AppContext'
import { useAuth } from '../../src/context/AuthContext'
import { Colors, Radius, Spacing } from '../../src/constants/theme'

/* ─── Auth Buttons ─────────────────────────────────────── */
function AppleSignInButton({ onPress, loading }: { onPress: () => void; loading: boolean }) {
  return (
    <TouchableOpacity onPress={onPress} disabled={loading} style={styles.authBtn} activeOpacity={0.8}>
      <Text style={styles.appleIcon}></Text>
      <Text style={styles.authBtnText}>
        {loading ? '登录中...' : '通过 Apple 登录'}
      </Text>
    </TouchableOpacity>
  )
}

function GoogleSignInButton({ onPress, loading }: { onPress: () => void; loading: boolean }) {
  return (
    <TouchableOpacity onPress={onPress} disabled={loading} style={styles.googleBtn} activeOpacity={0.8}>
      <Text style={styles.googleIcon}>G</Text>
      <Text style={styles.googleBtnText}>
        {loading ? '登录中...' : '通过 Google 登录'}
      </Text>
    </TouchableOpacity>
  )
}

/* ─── Stat Tile ────────────────────────────────────────── */
function StatTile({ Icon, value, label, color }: {
  Icon: typeof Trophy; value: number | string; label: string; color: string
}) {
  return (
    <View style={styles.statTile}>
      <View style={[styles.statTileIcon, { backgroundColor: `${color}15` }]}>
        <Icon size={16} color={color} />
      </View>
      <Text style={styles.statTileValue}>{value}</Text>
      <Text style={styles.statTileLabel}>{label}</Text>
    </View>
  )
}

/* ─── Menu Item ────────────────────────────────────────── */
function MenuItem({ Icon, label, desc, danger, badge, onPress }: {
  Icon: typeof Settings
  label: string
  desc?: string
  danger?: boolean
  badge?: string
  onPress?: () => void
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.menuItem}>
      <View style={[styles.menuIcon, danger && styles.menuIconDanger]}>
        <Icon size={16} color={danger ? '#F87171' : 'rgba(255,255,255,0.5)'} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuLabel, danger && { color: '#F87171' }]}>{label}</Text>
        {desc && <Text style={styles.menuDesc}>{desc}</Text>}
      </View>
      {badge && (
        <View style={styles.menuBadge}>
          <Text style={styles.menuBadgeText}>{badge}</Text>
        </View>
      )}
      <ChevronRight size={16} color="rgba(255,255,255,0.15)" />
    </TouchableOpacity>
  )
}

/* ─── Main Screen ──────────────────────────────────────── */
export default function ProfileScreen() {
  const { exercises, trainingPlans, trainingRecords } = useApp()
  const { user, isSignedIn, pickAvatar, signInWithApple, signInWithGoogle, signOut, updateProfile } = useAuth()
  const router = useRouter()
  const insets = useSafeAreaInsets()

  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState(user.displayName)
  const [authLoading, setAuthLoading] = useState<'apple' | 'google' | null>(null)

  const handleSignInApple = async () => {
    setAuthLoading('apple')
    try {
      await signInWithApple()
    } catch (e) {
      Alert.alert('登录失败', '请确保你的设备支持 Apple 登录')
    } finally {
      setAuthLoading(null)
    }
  }

  const handleSignInGoogle = async () => {
    setAuthLoading('google')
    try {
      await signInWithGoogle()
    } catch (e) {
      Alert.alert('登录失败', 'Google 登录暂未配置。请在 Firebase Console 中完成设置。')
    } finally {
      setAuthLoading(null)
    }
  }

  const handleSignOut = () => {
    Alert.alert(
      '退出登录',
      '退出后你的训练数据仍会保留在本地。',
      [
        { text: '取消', style: 'cancel' },
        { text: '退出', style: 'destructive', onPress: signOut },
      ]
    )
  }

  const handleSaveName = () => {
    const trimmed = nameInput.trim()
    if (trimmed) {
      updateProfile({ displayName: trimmed })
    } else {
      setNameInput(user.displayName)
    }
    setEditingName(false)
  }

  // Calculate stats
  const totalSets = trainingRecords.reduce((sum, r) =>
    sum + (r.records || []).reduce((es, er) => es + (er.sets?.length || 0), 0), 0
  )
  const totalVolume = trainingRecords.reduce((sum, r) =>
    sum + (r.records || []).reduce((es, er) =>
      es + (er.sets || []).reduce((ss, s) => ss + (s.weight || 0) * (s.reps || 0), 0), 0
    ), 0
  )

  // Streak calculation
  const trainingDatesSet = new Set(
    trainingRecords.map(r => {
      const d = new Date(r.completedAt)
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    })
  )
  let streak = 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let i = 0; i < 365; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    if (trainingDatesSet.has(key)) streak++
    else if (i > 0) break
  }

  const joinDate = new Date(user.createdAt).toLocaleDateString('zh-CN', {
    year: 'numeric', month: 'long',
  })

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>我的</Text>
        <TouchableOpacity onPress={() => router.push('/settings')} style={styles.settingsBtn}>
          <Settings size={20} color="rgba(255,255,255,0.5)" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* ─── Profile Card ─── */}
        <View style={styles.profileCard}>
          {/* Avatar */}
          <TouchableOpacity onPress={pickAvatar} activeOpacity={0.8} style={styles.avatarWrap}>
            {user.avatarUri ? (
              <Image source={{ uri: user.avatarUri }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitial}>
                  {user.displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.cameraBadge}>
              <Camera size={12} color="#fff" />
            </View>
          </TouchableOpacity>

          {/* Name */}
          <View style={styles.nameRow}>
            {editingName ? (
              <View style={styles.nameEditWrap}>
                <TextInput
                  value={nameInput}
                  onChangeText={setNameInput}
                  style={styles.nameInput}
                  autoFocus
                  onBlur={handleSaveName}
                  onSubmitEditing={handleSaveName}
                  returnKeyType="done"
                  maxLength={20}
                />
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => { setNameInput(user.displayName); setEditingName(true) }}
                style={styles.nameRow}
                activeOpacity={0.7}
              >
                <Text style={styles.userName}>{user.displayName}</Text>
                <Edit3 size={14} color="rgba(255,255,255,0.3)" />
              </TouchableOpacity>
            )}
          </View>

          {/* Auth status */}
          {isSignedIn ? (
            <View style={styles.authStatusRow}>
              <View style={styles.authBadge}>
                <View style={styles.authDot} />
                <Text style={styles.authBadgeText}>
                  已通过 {user.provider === 'apple' ? 'Apple' : 'Google'} 登录
                </Text>
              </View>
              {user.email && (
                <Text style={styles.emailText}>{user.email}</Text>
              )}
            </View>
          ) : (
            <Text style={styles.joinDate}>加入于 {joinDate}</Text>
          )}

          {/* Quick stats */}
          <View style={styles.quickStats}>
            <StatTile Icon={Dumbbell} value={exercises.length} label="动作" color="#A78BFA" />
            <StatTile Icon={ClipboardList} value={trainingPlans.length} label="方案" color="#34D399" />
            <StatTile Icon={Trophy} value={trainingRecords.length} label="训练" color="#FBBF24" />
            <StatTile Icon={Flame} value={streak} label="连续" color="#FB923C" />
          </View>
        </View>

        {/* ─── Training Overview ─── */}
        <View style={styles.overviewCard}>
          <Text style={styles.overviewTitle}>训练概览</Text>
          <View style={styles.overviewGrid}>
            <View style={styles.overviewItem}>
              <Target size={18} color="#A78BFA" />
              <Text style={styles.overviewValue}>{totalSets}</Text>
              <Text style={styles.overviewLabel}>总完成组数</Text>
            </View>
            <View style={styles.overviewDivider} />
            <View style={styles.overviewItem}>
              <BarChart3 size={18} color="#34D399" />
              <Text style={styles.overviewValue}>
                {totalVolume >= 1000 ? `${(totalVolume / 1000).toFixed(1)}k` : Math.round(totalVolume)}
              </Text>
              <Text style={styles.overviewLabel}>总负荷 (kg)</Text>
            </View>
            <View style={styles.overviewDivider} />
            <View style={styles.overviewItem}>
              <Calendar size={18} color="#FB923C" />
              <Text style={styles.overviewValue}>{trainingDatesSet.size}</Text>
              <Text style={styles.overviewLabel}>训练天数</Text>
            </View>
          </View>
        </View>

        {/* ─── Auth Section (if not signed in) ─── */}
        {!isSignedIn && (
          <View style={styles.authCard}>
            <View style={styles.authCardHeader}>
              <Shield size={20} color="#C4B5FD" />
              <View style={{ flex: 1 }}>
                <Text style={styles.authCardTitle}>登录账号</Text>
                <Text style={styles.authCardDesc}>同步训练数据，多设备使用</Text>
              </View>
            </View>

            {Platform.OS === 'ios' && (
              <AppleSignInButton
                onPress={handleSignInApple}
                loading={authLoading === 'apple'}
              />
            )}
            <GoogleSignInButton
              onPress={handleSignInGoogle}
              loading={authLoading === 'google'}
            />

            <Text style={styles.authDisclaimer}>
              登录即表示你同意 FORGE 的服务条款和隐私政策
            </Text>
          </View>
        )}

        {/* ─── Quick Actions ─── */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionHeader}>快捷操作</Text>
          <MenuItem
            Icon={Download}
            label="导出训练数据"
            desc="JSON 格式导出"
            onPress={async () => {
              const data = {
                exercises: exercises.map(({ videoUri, thumbnailUri, ...rest }) => rest),
                trainingPlans,
                trainingRecords,
                exportedAt: new Date().toISOString(),
              }
              try {
                const { default: Share } = await import('react-native')
                await (Share as any).share({
                  message: JSON.stringify(data, null, 2),
                  title: 'FORGE 训练数据',
                })
              } catch {}
            }}
          />
          <MenuItem
            Icon={Star}
            label="给 FORGE 评分"
            desc="你的支持是我们前进的动力"
            onPress={() => Alert.alert('提示', '即将推出')}
          />
          <MenuItem
            Icon={Settings}
            label="全部设置"
            desc="偏好、存储、隐私等"
            onPress={() => router.push('/settings')}
          />
        </View>

        {/* ─── Sign Out ─── */}
        {isSignedIn && (
          <TouchableOpacity onPress={handleSignOut} style={styles.signOutBtn} activeOpacity={0.7}>
            <LogOut size={16} color="#F87171" />
            <Text style={styles.signOutText}>退出登录</Text>
          </TouchableOpacity>
        )}

        {/* ─── About Footer ─── */}
        <View style={styles.aboutFooter}>
          <Text style={styles.aboutBrand}>FORGE</Text>
          <Text style={styles.aboutVersion}>版本 1.0.0 · 你的专属训练伙伴</Text>
          <Text style={styles.aboutCopyright}>Made with 💪 for fitness lovers</Text>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  pageHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.lg,
  },
  pageTitle: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  settingsBtn: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  scrollContent: { paddingHorizontal: Spacing.xl, paddingBottom: 120, gap: 20 },
  sectionHeader: {
    color: Colors.textTertiary, fontSize: 12, fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4,
  },

  // Profile card
  profileCard: {
    borderRadius: Radius.xxxl, padding: 24, alignItems: 'center', gap: 16,
    backgroundColor: 'rgba(124,58,237,0.08)',
    borderWidth: 1, borderColor: 'rgba(139,92,246,0.15)',
  },
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 88, height: 88, borderRadius: 44,
    borderWidth: 3, borderColor: 'rgba(139,92,246,0.4)',
  },
  avatarPlaceholder: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: 'rgba(139,92,246,0.4)',
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5, shadowRadius: 12,
  },
  avatarInitial: { color: '#fff', fontSize: 36, fontWeight: '900' },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Colors.primary, borderWidth: 2, borderColor: Colors.bgElevated,
    justifyContent: 'center', alignItems: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameEditWrap: {
    borderBottomWidth: 2, borderBottomColor: Colors.primary,
  },
  nameInput: {
    color: '#fff', fontSize: 20, fontWeight: '700',
    paddingHorizontal: 8, paddingVertical: 4, minWidth: 120, textAlign: 'center',
  },
  userName: { color: '#fff', fontSize: 20, fontWeight: '700' },
  joinDate: { color: Colors.textTertiary, fontSize: 12 },
  authStatusRow: { alignItems: 'center', gap: 4 },
  authBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderWidth: 1, borderColor: 'rgba(34,197,94,0.2)',
    borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 4,
  },
  authDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#34D399' },
  authBadgeText: { color: '#6EE7B7', fontSize: 12, fontWeight: '600' },
  emailText: { color: Colors.textMuted, fontSize: 11, marginTop: 2 },
  quickStats: {
    flexDirection: 'row', width: '100%',
    borderRadius: Radius.xl, backgroundColor: 'rgba(0,0,0,0.3)',
    padding: 14, gap: 4,
  },
  statTile: { flex: 1, alignItems: 'center', gap: 4 },
  statTileIcon: {
    width: 32, height: 32, borderRadius: Radius.lg,
    justifyContent: 'center', alignItems: 'center',
  },
  statTileValue: { color: '#fff', fontSize: 20, fontWeight: '900' },
  statTileLabel: { color: Colors.textMuted, fontSize: 10, fontWeight: '500' },

  // Overview card
  overviewCard: {
    borderRadius: Radius.xxxl, padding: 20, gap: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border,
  },
  overviewTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  overviewGrid: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
  },
  overviewItem: { alignItems: 'center', gap: 6, flex: 1 },
  overviewValue: { color: '#fff', fontSize: 22, fontWeight: '900' },
  overviewLabel: { color: Colors.textMuted, fontSize: 11, fontWeight: '500' },
  overviewDivider: { width: 1, height: 50, backgroundColor: 'rgba(255,255,255,0.06)' },

  // Auth card
  authCard: {
    borderRadius: Radius.xxxl, padding: 20, gap: 14,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: Colors.border,
  },
  authCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  authCardTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  authCardDesc: { color: Colors.textTertiary, fontSize: 12, marginTop: 2 },
  authBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    paddingVertical: 14, borderRadius: Radius.xl,
    backgroundColor: '#fff',
  },
  appleIcon: { fontSize: 20, color: '#000' },
  authBtnText: { color: '#000', fontSize: 15, fontWeight: '700' },
  googleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    paddingVertical: 14, borderRadius: Radius.xl,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  googleIcon: {
    fontSize: 18, fontWeight: '700',
    color: '#4285F4',
    width: 24, height: 24, textAlign: 'center', lineHeight: 24,
    borderRadius: 12, backgroundColor: '#fff',
    overflow: 'hidden',
  },
  googleBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  authDisclaimer: {
    color: Colors.textMuted, fontSize: 11, textAlign: 'center', lineHeight: 16,
  },

  // Menu
  menuSection: { gap: 8 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: 14, borderRadius: Radius.xl,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  menuIcon: {
    width: 36, height: 36, borderRadius: Radius.lg,
    backgroundColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center', alignItems: 'center',
  },
  menuIconDanger: { backgroundColor: 'rgba(239,68,68,0.08)' },
  menuLabel: { color: '#fff', fontSize: 14, fontWeight: '600' },
  menuDesc: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  menuBadge: {
    backgroundColor: 'rgba(139,92,246,0.15)',
    borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 2,
  },
  menuBadgeText: { color: '#C4B5FD', fontSize: 11, fontWeight: '600' },

  // Sign out
  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: Radius.xl,
    backgroundColor: 'rgba(239,68,68,0.06)',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.15)',
  },
  signOutText: { color: '#F87171', fontSize: 14, fontWeight: '700' },

  // About footer
  aboutFooter: {
    alignItems: 'center', paddingVertical: 20, gap: 4,
  },
  aboutBrand: { color: Colors.primaryLight, fontSize: 24, fontWeight: '900' },
  aboutVersion: { color: Colors.textMuted, fontSize: 12 },
  aboutCopyright: { color: Colors.textMuted, fontSize: 11, marginTop: 4 },
})
