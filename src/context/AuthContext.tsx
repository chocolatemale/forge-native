import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as ImagePicker from 'expo-image-picker'
import { Paths, Directory, File } from 'expo-file-system'

const AUTH_KEY = 'forge_user_profile'

export interface UserProfile {
  uid: string | null
  displayName: string
  avatarUri: string | null
  email: string | null
  provider: 'apple' | 'google' | 'local'
  createdAt: string
}

const defaultProfile: UserProfile = {
  uid: null,
  displayName: 'Forge 训练者',
  avatarUri: null,
  email: null,
  provider: 'local',
  createdAt: new Date().toISOString(),
}

interface AuthContextValue {
  user: UserProfile
  loading: boolean
  isSignedIn: boolean
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>
  pickAvatar: () => Promise<void>
  signInWithApple: () => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function getAvatarDir() {
  return new Directory(Paths.document, 'avatar')
}

async function saveAvatarFile(sourceUri: string): Promise<string> {
  const dir = getAvatarDir()
  if (!dir.exists) dir.create()
  const source = new File(sourceUri)
  const dest = new File(dir, `avatar_${Date.now()}.jpg`)
  source.copy(dest)
  return dest.uri
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile>(defaultProfile)
  const [loading, setLoading] = useState(true)

  // Load saved profile
  useEffect(() => {
    AsyncStorage.getItem(AUTH_KEY).then(raw => {
      if (raw) {
        try {
          const saved = JSON.parse(raw) as UserProfile
          setUser({ ...defaultProfile, ...saved })
        } catch {}
      }
      setLoading(false)
    })
  }, [])

  // Persist profile changes
  const persistProfile = useCallback(async (profile: UserProfile) => {
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(profile))
  }, [])

  const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
    setUser(prev => {
      const updated = { ...prev, ...updates }
      persistProfile(updated)
      return updated
    })
  }, [persistProfile])

  const pickAvatar = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    })
    if (!result.canceled && result.assets[0]) {
      try {
        const savedUri = await saveAvatarFile(result.assets[0].uri)
        await updateProfile({ avatarUri: savedUri })
      } catch (e) {
        console.warn('Failed to save avatar:', e)
      }
    }
  }, [updateProfile])

  const signInWithApple = useCallback(async () => {
    try {
      const AppleAuthentication = await import('expo-apple-authentication')
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      })

      const fullName = credential.fullName
      const displayName = fullName
        ? [fullName.familyName, fullName.givenName].filter(Boolean).join('')
        : user.displayName

      await updateProfile({
        uid: credential.user,
        displayName: displayName || user.displayName,
        email: credential.email || user.email,
        provider: 'apple',
      })
    } catch (e: any) {
      if (e.code === 'ERR_REQUEST_CANCELED') return
      throw e
    }
  }, [updateProfile, user])

  const signInWithGoogle = useCallback(async () => {
    try {
      const { GoogleSignin } = await import('@react-native-google-signin/google-signin')

      // Check if Google Sign-In is configured
      try {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
      } catch {
        // On iOS, hasPlayServices may throw; safe to continue
      }

      const response = await GoogleSignin.signIn()

      if (response.type === 'success' && response.data?.user) {
        const gUser = response.data.user
        await updateProfile({
          uid: gUser.id,
          displayName: gUser.name || user.displayName,
          email: gUser.email,
          avatarUri: gUser.photo || user.avatarUri,
          provider: 'google',
        })
      }
    } catch (e: any) {
      // User cancelled or not configured
      if (e.code === 'SIGN_IN_CANCELLED' || e.code === '12501') return
      throw e
    }
  }, [updateProfile, user])

  const signOut = useCallback(async () => {
    setUser({
      ...defaultProfile,
      createdAt: user.createdAt, // Keep original join date
    })
    await AsyncStorage.removeItem(AUTH_KEY)
  }, [user.createdAt])

  const value: AuthContextValue = {
    user,
    loading,
    isSignedIn: user.provider !== 'local',
    updateProfile,
    pickAvatar,
    signInWithApple,
    signInWithGoogle,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
