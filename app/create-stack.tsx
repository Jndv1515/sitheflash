import axios from 'axios';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const API_BASE_URL = 'http://192.168.18.38:3002/api';
export default function CreateStackScreen() {
  const [name, setName] = useState('');
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start(); }, []);

  const handleCreate = async () => {
    if (!name.trim()) return Alert.alert("Empty Name", "Please name your collection!");
    try {
      await axios.post(`${API_BASE_URL}/stacks`, { name });
      router.replace('/home');
    } catch (e) { Alert.alert("Error", "Could not create stack."); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FAF9F6' }}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}><Text style={styles.backText}>← CANCEL</Text></TouchableOpacity>
        <Animated.View style={{ opacity: fadeAnim, width: '100%' }}>
          <Text style={styles.header}>New Collection</Text>
          <Text style={styles.sub}>What would you like to call this collection?</Text>
          <View style={styles.inputBox}>
            <TextInput 
              style={styles.input} 
              value={name} 
              onChangeText={setName} 
              placeholder="Tap to name stack..." 
              autoFocus={false} 
            />
          </View>
          <TouchableOpacity style={styles.btn} onPress={handleCreate}><Text style={styles.btnText}>CREATE STACK</Text></TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 35, justifyContent: 'center', alignItems: 'center' },
  backBtn: { position: 'absolute', top: 60, left: 30 },
  backText: { color: '#888', fontWeight: 'bold' },
  header: { color: '#2D3436', fontSize: 36, fontWeight: '900', textAlign: 'center' },
  sub: { color: '#AAA', textAlign: 'center', marginBottom: 40, marginTop: 10 },
  inputBox: { width: '100%', backgroundColor: '#FFF', borderRadius: 25, elevation: 3, marginBottom: 30 },
  input: { padding: 25, fontSize: 20, textAlign: 'center', color: '#2D3436' },
  btn: { backgroundColor: '#FFD670', width: '100%', padding: 22, borderRadius: 25, alignItems: 'center', elevation: 5 },
  btnText: { color: '#FFF', fontWeight: '900', fontSize: 16 }
});