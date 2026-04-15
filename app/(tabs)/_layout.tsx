import { Tabs, useRouter } from 'expo-router'
import { View, TouchableOpacity, StyleSheet } from 'react-native'
import { Dumbbell, ClipboardList, BarChart3, User, Plus } from 'lucide-react-native'
import { Colors } from '../../src/constants/theme'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

function TabIcon({ Icon, focused }: { Icon: typeof Dumbbell; focused: boolean }) {
  return (
    <View style={focused ? styles.iconActive : undefined}>
      <Icon size={22} color={focused ? Colors.primaryLight : 'rgba(255,255,255,0.4)'} />
    </View>
  )
}

export default function TabLayout() {
  const router = useRouter()
  const insets = useSafeAreaInsets()

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: 'rgba(10,10,20,0.95)',
          borderTopColor: 'rgba(255,255,255,0.06)',
          borderTopWidth: 1,
          height: 70 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 6,
        },
        tabBarActiveTintColor: Colors.primaryLight,
        tabBarInactiveTintColor: 'rgba(255,255,255,0.28)',
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: '动作库',
          tabBarIcon: ({ focused }) => <TabIcon Icon={Dumbbell} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="plans"
        options={{
          title: '方案',
          tabBarIcon: ({ focused }) => <TabIcon Icon={ClipboardList} focused={focused} />,
        }}
      />
      {/* Big center plus button — the soul */}
      <Tabs.Screen
        name="upload-placeholder"
        options={{
          title: '上传',
          tabBarButton: () => (
            <View style={styles.uploadWrapper}>
              <TouchableOpacity
                onPress={() => router.push('/upload')}
                activeOpacity={0.8}
                style={styles.uploadBtn}
              >
                <View style={styles.uploadGlow} />
                <View style={styles.uploadInner}>
                  <Plus size={22} color="#fff" strokeWidth={2.5} />
                </View>
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="records"
        options={{
          title: '记录',
          tabBarIcon: ({ focused }) => <TabIcon Icon={BarChart3} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: '我的',
          tabBarIcon: ({ focused }) => <TabIcon Icon={User} focused={focused} />,
        }}
      />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  iconActive: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  uploadWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtn: {
    top: -16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadGlow: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    opacity: 0.5,
    transform: [{ scale: 1.15 }],
  },
  uploadInner: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.6,
    shadowRadius: 14,
    elevation: 8,
  },
})
