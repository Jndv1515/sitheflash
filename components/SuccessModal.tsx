import React, { useEffect, useRef } from 'react';
import { Animated, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface SuccessModalProps {
  visible: boolean;
  score: number;
  total: number;
  onClose: () => void;
}

export const SuccessModal = ({ visible, score, total, onClose }: SuccessModalProps) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 40,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <Animated.View style={[styles.modalContainer, { transform: [{ scale: scaleAnim }] }]}>
          <Text style={styles.emoji}>🥳</Text>
          <Text style={styles.title}>Yay! Finished!</Text>
          
          <Text style={styles.subtitle}>
            You got <Text style={styles.scoreText}>{score}/{total}</Text> correct!
          </Text>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Back to Home</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { width: '80%', backgroundColor: '#FFF', borderRadius: 35, padding: 30, alignItems: 'center', elevation: 20 },
  emoji: { fontSize: 60, marginBottom: 15 },
  title: { fontSize: 24, fontWeight: '900', color: '#2D3436', marginBottom: 10 },
  subtitle: { fontSize: 16, color: '#B2BEC3', textAlign: 'center', marginBottom: 25, fontWeight: '600' },
  scoreText: { color: '#6C5CE7', fontWeight: '900' },
  closeBtn: { backgroundColor: '#6C5CE7', paddingVertical: 15, borderRadius: 20, width: '100%' },
  closeBtnText: { color: '#FFF', fontWeight: '900', textAlign: 'center', fontSize: 16 },
});