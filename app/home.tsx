import axios from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  FlatList,
  Image,
  StatusBar,
  StyleSheet, Text, TouchableOpacity, View
} from 'react-native';

const API_BASE_URL = 'http://192.168.18.38:3002/api';
const COLORS = ['#6C5CE7', '#FD79A8', '#00B894', '#F0932B', '#E84393', '#0984E3'];
const BOOK_ICONS = [
  require('../assets/images/book.png'),
  require('../assets/images/book1.png'),
  require('../assets/images/book2.png'),
  require('../assets/images/book3.png'),
  require('../assets/images/book4.png'),
  require('../assets/images/book5.png')
];

const getRandomIcon = (item: Stack) => {
  if (item.iconIndex !== undefined) {
    return BOOK_ICONS[item.iconIndex % BOOK_ICONS.length];
  }
  // Fallback for old stacks without iconIndex
  const hash = item._id.split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0);
    return a & a;
  }, 0);
  return BOOK_ICONS[Math.abs(hash) % BOOK_ICONS.length];
};

interface Stack {
  _id: string;
  name: string;
  iconIndex?: number;
  cards?: any[];
}

export default function HomeScreen() {
  const [stacks, setStacks] = useState<Stack[]>([]);
  const router = useRouter();

  const fetchStacks = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/stacks`);
      setStacks(res.data);
    } catch (e) { 
      // Silently fall back to mock data for development
      setStacks([
        { _id: '1', name: 'Sample Stack 1', cards: [{}, {}, {}] },
        { _id: '2', name: 'Sample Stack 2', cards: [{}, {}] }
      ]);
    }
  };

  useFocusEffect(useCallback(() => { 
    fetchStacks(); 
  }, []));

  const handleDelete = async (id: string) => {
    // Optimistic update - remove from UI immediately
    const originalStacks = stacks;
    setStacks(prev => prev.filter(stack => stack._id !== id));
    
    try {
      await axios.delete(`${API_BASE_URL}/stacks/${id}`);
    } catch (e) {
      // Revert on error
      setStacks(originalStacks);
      Alert.alert("Error", "Could not delete stack.");
    }
  };

  const AnimatedStack = ({ item, index }: { item: Stack, index: number }) => {
    const [isFlipped, setIsFlipped] = useState(false);
    const flipAnim = useRef(new Animated.Value(0)).current;

    const toggleFlip = (showDelete: boolean) => {
      setIsFlipped(showDelete);
      Animated.spring(flipAnim, {
        toValue: showDelete ? 180 : 0,
        friction: 8,
        tension: 10,
        useNativeDriver: true,
      }).start();
    };

    const frontInterpolate = flipAnim.interpolate({
      inputRange: [0, 180],
      outputRange: ['0deg', '180deg'],
    });

    const backInterpolate = flipAnim.interpolate({
      inputRange: [0, 180],
      outputRange: ['180deg', '360deg'],
    });

    const frontAnimatedStyle = { transform: [{ rotateY: frontInterpolate }] };
    const backAnimatedStyle = { transform: [{ rotateY: backInterpolate }] };

    return (
      <View style={styles.gridItem}>
        {/* FRONT SIDE */}
        <Animated.View style={[styles.stackCard, styles.flipCard, frontAnimatedStyle, { backgroundColor: COLORS[index % COLORS.length], zIndex: isFlipped ? 0 : 1 }]}>
          <TouchableOpacity 
            style={styles.cardInternal}
            onPress={() => router.push({ pathname: `/study/${item._id}`, params: { name: item.name } })}
            onLongPress={() => toggleFlip(true)}
            delayLongPress={500}
          >
            <Image source={getRandomIcon(item)} style={styles.cardIcon} />
            <Text style={styles.stackTitle} numberOfLines={2}>{item.name}</Text>
            <View style={styles.badge}><Text style={styles.badgeText}>{item.cards?.length || 0} CARDS</Text></View>
          </TouchableOpacity>
        </Animated.View>

        {/* BACK SIDE (DELETE) */}
        <Animated.View style={[styles.stackCard, styles.flipCard, styles.flipCardBack, backAnimatedStyle, { backgroundColor: '#FF7675', zIndex: isFlipped ? 1 : 0 }]}>
          <Text style={styles.deleteTitle}>Delete this stack?</Text>
          <TouchableOpacity style={styles.deleteConfirmBtn} onPress={() => handleDelete(item._id)}>
             <Text style={styles.deleteBtnText}>CONFIRM</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => toggleFlip(false)}>
             <Text style={styles.cancelText}>CANCEL</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <View>
          <Text style={styles.mainTitle}>FlashLearn</Text>
          <Text style={styles.subTitle}>Ready to study?</Text>
        </View>
        <TouchableOpacity style={styles.pomoBtn} onPress={() => router.push('/secret')}>
          <Image source={require('../assets/coffee.png')} style={styles.coffeeIcon} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={stacks}
        keyExtractor={(item) => item._id}
        numColumns={2} 
        renderItem={({ item, index }) => <AnimatedStack item={item} index={index} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      <TouchableOpacity style={styles.fab} onPress={() => router.push('/create-stack')}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6', paddingHorizontal: 15 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 60, marginBottom: 20, paddingHorizontal: 10, alignItems: 'center' },
  mainTitle: { color: '#2D3436', fontSize: 28, fontWeight: '900' },
  subTitle: { color: '#B2BEC3', fontSize: 16, fontWeight: '500' },
  pomoBtn: { width: 55, height: 55, borderRadius: 18, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 4 },
  coffeeIcon: { width: 30, height: 30 },
  listContent: { paddingBottom: 100 },
  gridItem: { flex: 0.5, padding: 8, height: 180 },
  
  stackCard: { 
    flex: 1,
    borderRadius: 25, 
    elevation: 8, 
    shadowColor: '#000', 
    shadowOpacity: 0.15, 
    shadowRadius: 10,
    backfaceVisibility: 'hidden', // Crucial for flip effect
  },
  cardInternal: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  flipCard: { position: 'absolute', top: 8, left: 8, right: 8, bottom: 8 },
  flipCardBack: { justifyContent: 'center', alignItems: 'center', padding: 20 },
  
  cardIcon: { width: 35, height: 35, marginBottom: 12 },
  stackTitle: { fontSize: 16, fontWeight: 'bold', color: '#FFF', textAlign: 'center', marginBottom: 10 },
  badge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingVertical: 5, paddingHorizontal: 12, borderRadius: 12 },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
  
  deleteTitle: { color: '#FFF', fontWeight: '900', fontSize: 14, marginBottom: 15 },
  deleteConfirmBtn: { backgroundColor: '#FFF', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 15, marginBottom: 10 },
  deleteBtnText: { color: '#FF7675', fontWeight: '900', fontSize: 12 },
  cancelText: { color: '#FFF', fontSize: 11, fontWeight: 'bold', opacity: 0.8 },

  fab: { position: 'absolute', bottom: 30, right: 30, width: 65, height: 65, borderRadius: 20, backgroundColor: '#2D3436', justifyContent: 'center', alignItems: 'center', elevation: 10 },
  fabText: { color: '#FFF', fontSize: 35 }
});