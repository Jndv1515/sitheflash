import axios from 'axios';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const API_BASE_URL = 'http://192.168.18.38:3002/api';
export default function AddCardScreen() {
  const { stackId, cardId, oldFront, oldBack } = useLocalSearchParams();
  const router = useRouter();
  const [front, setFront] = useState((oldFront as string) || '');
  const [back, setBack] = useState((oldBack as string) || '');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const toastY = useRef(new Animated.Value(-100)).current;
  const toastOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => { Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start(); }, []);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    Animated.parallel([
      Animated.spring(toastY, { toValue: 60, friction: 5, useNativeDriver: true }),
      Animated.timing(toastOpacity, { toValue: 1, duration: 300, useNativeDriver: true })
    ]).start();
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(toastY, { toValue: -100, duration: 300, useNativeDriver: true }),
        Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true })
      ]).start(() => setShowToast(false));
    }, 2000);
  };

  const handleSave = async () => {
    if (!front.trim() || !back.trim()) {
      triggerToast('Please fill in both question and answer', 'error');
      return;
    }
    if (front.trim().length > 500 || back.trim().length > 500) {
      triggerToast('Text too long. Keep under 500 characters.', 'error');
      return;
    }
    try {
      if (cardId) {
        await axios.put(`${API_BASE_URL}/cards/${cardId}`, { front: front.trim(), back: back.trim() });
        triggerToast('Card updated successfully');
        setTimeout(() => router.back(), 1000);
      } else {
        await axios.post(`${API_BASE_URL}/stacks/${stackId}/cards`, { front: front.trim(), back: back.trim() });
        setFront('');
        setBack('');
        triggerToast('Card Added Successfully');
      }
    } catch (e: any) {
      if (e.response?.status === 404) {
        triggerToast('Stack not found', 'error');
      } else if (e.response?.status === 400) {
        triggerToast('Invalid card data', 'error');
      } else if (e.code === 'NETWORK_ERROR' || !e.response) {
        triggerToast('No internet connection', 'error');
      } else {
        triggerToast('Failed to save card. Please try again.', 'error');
      }
    }
  };

  return (
    <View style={styles.outerContainer}>
      <StatusBar barStyle="dark-content" />
      {showToast && (
        <View style={styles.toastWrapper} pointerEvents="none">
          <Animated.View style={[styles.toast, { backgroundColor: toastType === 'error' ? '#FF6B6B' : '#2D3436' }, { transform: [{ translateY: toastY }], opacity: toastOpacity }]}>
            <Text style={styles.toastText}>{toastMessage}</Text>
          </Animated.View>
        </View>
      )}
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()} style={styles.doneBtn}><Text style={styles.doneText}>DONE</Text></TouchableOpacity>
        <Animated.View style={{ opacity: fadeAnim, width: '100%' }}>
          <Text style={styles.headerTitle}>{cardId ? "Update Card" : "New Card"}</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>QUESTION / FRONT</Text>
            <TextInput 
              style={styles.textInput} 
              value={front} 
              onChangeText={setFront} 
              placeholder="Tap to type question..." 
              multiline 
              autoFocus={false} 
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>ANSWER / BACK</Text>
            <TextInput 
              style={styles.textInput} 
              value={back} 
              onChangeText={setBack} 
              placeholder="Tap to type answer..." 
              multiline 
              autoFocus={false}
            />
          </View>
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: cardId ? '#55EFC4' : '#74B9FF' }]} onPress={handleSave}>
            <Text style={styles.saveBtnText}>{cardId ? "SAVE CHANGES" : "ADD TO STACK"}</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: '#FAF9F6' },
  scrollContainer: { paddingHorizontal: 30, paddingTop: 60, paddingBottom: 40, flexGrow: 1 },
  toastWrapper: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', zIndex: 999 },
  toast: { backgroundColor: '#2D3436', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 25, elevation: 10 },
  toastText: { color: '#FFF', fontWeight: 'bold' },
  doneBtn: { alignSelf: 'flex-end', padding: 10 },
  doneText: { color: '#74B9FF', fontWeight: '900' },
  headerTitle: { color: '#2D3436', fontSize: 32, fontWeight: '900', marginBottom: 30, textAlign: 'center' },
  inputGroup: { width: '100%', marginBottom: 20 },
  inputLabel: { fontSize: 10, fontWeight: '900', color: '#BBB', marginBottom: 8, marginLeft: 5 },
  textInput: { backgroundColor: '#FFF', padding: 20, borderRadius: 20, minHeight: 100, fontSize: 16, color: '#2D3436', elevation: 3, textAlignVertical: 'top' },
  saveBtn: { width: '100%', padding: 20, borderRadius: 20, alignItems: 'center', marginTop: 10, elevation: 5 },
  saveBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16 }
});