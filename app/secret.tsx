import { Audio } from 'expo-av';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function PomodoroScreen() {
  const router = useRouter();
  const [seconds, setSeconds] = useState(300);
  const [isActive, setIsActive] = useState(false);
  
  const soundRef = useRef<Audio.Sound | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let mounted = true;
    
    async function loadAudio() {
      try {
        // Set audio mode first
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: false,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
        
        const { sound } = await Audio.Sound.createAsync(
          require('../assets/bgm/odyssey.mp3'),
          { 
            shouldPlay: false, 
            isLooping: true, 
            volume: 1.0
          }
        );
        
        if (mounted) {
          soundRef.current = sound;
          // Preload the sound
          await sound.setStatusAsync({ shouldPlay: false });
          console.log('Audio loaded and ready');
        }
      } catch (e) {
        console.log("Audio Load Error:", e);
        // Retry loading after 1 second
        setTimeout(() => {
          if (mounted) loadAudio();
        }, 1000);
      }
    }
    
    loadAudio();
    
    return () => {
      mounted = false;
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        handleStopAudio();
      };
    }, [])
  );

  const handleStopAudio = async () => {
    setIsActive(false);
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
      } catch (e) { console.log(e); }
    }
  };

  const toggleMusicAndTimer = async () => {
    if (!soundRef.current) {
      console.log('Sound not loaded yet, please wait...');
      return;
    }

    try {
      const status = await soundRef.current.getStatusAsync();
      
      if (isActive) {
        setIsActive(false);
        await soundRef.current.pauseAsync();
      } else {
        setIsActive(true);
        if (status.isLoaded) {
          await soundRef.current.playAsync();
        }
      }
    } catch (e) {
      console.log('Toggle Error:', e);
      setIsActive(false);
    }
  };

  // Timer & Animation logic
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isActive && seconds > 0) {
      interval = setInterval(() => setSeconds(s => s - 1), 1000);
    } else if (seconds === 0) {
      handleStopAudio();
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, seconds]);

  useEffect(() => {
    if (isActive) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      Animated.spring(pulseAnim, { toValue: 1, useNativeDriver: true }).start();
    }
  }, [isActive]);

  const formatTime = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toString().padStart(2, '0')}`;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← FINISH</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Focus Time</Text>

      <Animated.View style={[styles.timerCircle, { transform: [{ scale: pulseAnim }] }]}>
        <Text style={styles.timerText}>{formatTime(seconds)}</Text>
        <Text style={styles.statusText}>{isActive ? "FOCUSING" : "READY?"}</Text>
      </Animated.View>

      <View style={styles.controlBox}>
        <TouchableOpacity 
          activeOpacity={0.7}
          style={[styles.mainBtn, { backgroundColor: isActive ? '#FF7675' : '#00B894' }]} 
          onPress={toggleMusicAndTimer}
        >
          <Text style={styles.btnText}>{isActive ? "PAUSE" : "PLAY"}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.resetBtn} 
          onPress={() => { setSeconds(300); handleStopAudio(); }}
        >
          <Text style={styles.resetText}>RESET TIMER</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAB1A0', justifyContent: 'center', alignItems: 'center', padding: 30 },
  backBtn: { position: 'absolute', top: 60, left: 30 },
  backText: { color: '#FFF', fontWeight: '900', opacity: 0.8 },
  title: { color: '#FFF', fontSize: 32, fontWeight: '900', marginBottom: 50 },
  timerCircle: { width: 280, height: 280, borderRadius: 140, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 20 },
  timerText: { fontSize: 80, fontWeight: '900', color: '#2D3436' },
  statusText: { color: '#FAB1A0', fontWeight: '900', letterSpacing: 2, marginTop: 5 },
  controlBox: { width: '100%', marginTop: 60, alignItems: 'center' },
  mainBtn: { width: '80%', padding: 20, borderRadius: 25, elevation: 8 },
  btnText: { color: '#FFF', textAlign: 'center', fontWeight: '900', fontSize: 20, letterSpacing: 1 },
  resetBtn: { marginTop: 25, padding: 10 },
  resetText: { color: '#FFF', fontWeight: '700', opacity: 0.6 }
});