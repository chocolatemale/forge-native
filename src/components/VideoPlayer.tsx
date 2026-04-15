import React, { useState, useCallback, useEffect } from 'react'
import { View, TouchableOpacity, StyleSheet, Dimensions } from 'react-native'
import { useVideoPlayer, VideoView } from 'expo-video'
import { Play, Pause, Maximize2, Minimize2 } from 'lucide-react-native'
import { Colors, Radius } from '../constants/theme'

interface Props {
  uri: string
}

export default function VideoPlayer({ uri }: Props) {
  const [fullscreen, setFullscreen] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showControls, setShowControls] = useState(true)

  const player = useVideoPlayer(uri, p => {
    p.loop = true
    p.muted = false
  })

  useEffect(() => {
    const sub = player.addListener('playingChange', ({ isPlaying: playing }) => {
      setIsPlaying(playing)
      if (playing) {
        // Auto-hide controls after 2s when playing
        const timer = setTimeout(() => setShowControls(false), 2000)
        return () => clearTimeout(timer)
      } else {
        setShowControls(true)
      }
    })
    return () => sub.remove()
  }, [player])

  const togglePlay = useCallback(() => {
    if (player.playing) {
      player.pause()
    } else {
      player.play()
    }
  }, [player])

  const handleVideoTap = useCallback(() => {
    if (isPlaying) {
      // Toggle controls visibility when playing
      setShowControls(prev => !prev)
    } else {
      // If paused, play
      player.play()
    }
  }, [isPlaying, player])

  if (fullscreen) {
    const { width, height } = Dimensions.get('window')
    return (
      <View style={[styles.fullscreen, { width, height }]}>
        <VideoView
          player={player}
          style={{ width, height }}
          contentFit="contain"
          nativeControls
          allowsVideoFrameAnalysis={false}
        />
        <TouchableOpacity
          onPress={() => setFullscreen(false)}
          style={styles.exitFullscreen}
          activeOpacity={0.7}
        >
          <Minimize2 size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity activeOpacity={1} onPress={handleVideoTap} style={styles.videoWrap}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="contain"
          nativeControls={false}
          allowsVideoFrameAnalysis={false}
        />
        {/* Play/Pause overlay — only show when controls visible */}
        {showControls && (
          <View style={[styles.playOverlay, isPlaying && styles.playOverlayPlaying]}>
            <TouchableOpacity onPress={togglePlay} style={styles.playBtn} activeOpacity={0.7}>
              {isPlaying ? (
                <Pause size={20} fill="#fff" color="#fff" />
              ) : (
                <Play size={20} fill="#fff" color="#fff" style={{ marginLeft: 3 }} />
              )}
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => {
          player.play()
          setFullscreen(true)
        }}
        style={styles.fsBtn}
        activeOpacity={0.7}
      >
        <Maximize2 size={13} color="#fff" />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 9 / 16,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  videoWrap: { flex: 1 },
  video: { width: '100%', height: '100%' },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  playOverlayPlaying: {
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  playBtn: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'center', alignItems: 'center',
  },
  fsBtn: {
    position: 'absolute', top: 10, right: 10,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  fullscreen: {
    position: 'absolute', top: 0, left: 0,
    backgroundColor: '#000', zIndex: 100,
  },
  exitFullscreen: {
    position: 'absolute', top: 50, right: 20,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
})
