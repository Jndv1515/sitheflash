import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StatusBar, StyleSheet, Text, View, Image } from 'react-native';

let hasShownSplash = false;

export default function SplashScreen() {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const textSlideAnim = useRef(new Animated.Value(50)).current;
  const textOpacityAnim = useRef(new Animated.Value(0)).current;
  const titleSlideAnim = useRef(new Animated.Value(-30)).current;
  const titleOpacityAnim = useRef(new Animated.Value(0)).current;
  const [shouldShowSplash, setShouldShowSplash] = useState(!hasShownSplash);

  useEffect(() => {
    if (!shouldShowSplash) {
      router.replace('/home');
      return;
    }

    hasShownSplash = true;
    
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(titleSlideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(titleOpacityAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textSlideAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(textOpacityAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ]).start();

    const timer = setTimeout(() => {
      router.replace('/home');
    }, 3000);

    return () => clearTimeout(timer);
  }, [shouldShowSplash]);

  if (!shouldShowSplash) {
    return null;
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <Animated.View 
        style={[
          styles.logoContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Image 
          source={require('../assets/images/loading.gif')} 
          style={styles.logoGif}
        />
      </Animated.View>
      
      <Animated.View 
        style={[
          styles.titleContainer,
          {
            opacity: titleOpacityAnim,
            transform: [{ translateY: titleSlideAnim }],
          },
        ]}
      >
        <Text style={styles.appName}>FLASHLEARN</Text>
      </Animated.View>
      
      <Animated.View 
        style={[
          styles.taglineContainer,
          {
            opacity: textOpacityAnim,
            transform: [{ translateY: textSlideAnim }],
          },
        ]}
      >
        <Text style={styles.tagline}>Your Learning Buddy</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F4E6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 50,
  },
  logoGif: {
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  appName: {
    fontSize: 36,
    fontWeight: '900',
    color: '#5D4E75',
    marginBottom: 10,
    letterSpacing: 1,
  },
  taglineContainer: {
    position: 'absolute',
    bottom: 100,
  },
  tagline: {
    fontSize: 18,
    color: '#8B7CA3',
    fontWeight: '600',
    textAlign: 'center',
  },
});