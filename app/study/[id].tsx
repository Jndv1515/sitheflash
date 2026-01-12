import axios from 'axios';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

interface Card {
  _id: string;
  front: string;
  back: string;
}

const API_BASE_URL = 'http://192.168.18.38:3002/api';
// Pastel colors for the cards
const CARD_COLORS = ['#E3F2FD', '#FCE4EC', '#E8F5E9', '#FFF3E0', '#F3E5F5', '#E0F2F1'];

export default function StudyScreen() {
  const { id, name } = useLocalSearchParams();
  const router = useRouter();
  const [cards, setCards] = useState<Card[]>([]);

  const fetchCards = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/stacks/${id}`);
      setCards(res.data.cards);
    } catch (e) {
      Alert.alert("Error", "Failed to load cards. Please check your connection.");
    }
  };

  useFocusEffect(useCallback(() => { fetchCards(); }, [id]));

  const deleteCard = async (cardId: string) => {
    Alert.alert(
      "Delete Card", 
      "Remove this card forever?", 
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive", 
          onPress: async () => {
            try {
              await axios.delete(`${API_BASE_URL}/cards/${cardId}`);
              setCards((prev) => prev.filter(card => card._id !== cardId));
            } catch (e) {
              try {
                await axios.delete(`${API_BASE_URL}/stacks/${id}/cards/${cardId}`);
                setCards((prev) => prev.filter(card => card._id !== cardId));
              } catch (err2) {
                Alert.alert("Error", "Could not delete card. Please check server.");
              }
            }
          } 
        }
      ]
    );
  };

  const renderCard = ({ item, index }: { item: Card, index: number }) => {
    const cardBg = CARD_COLORS[index % CARD_COLORS.length];

    return (
      <View style={[styles.card, { backgroundColor: cardBg }]}>
        <TouchableOpacity 
          style={styles.cardContent}
          onPress={() => router.push({
            pathname: '/study/add-card',
            params: { 
                stackId: id, 
                cardId: item._id, 
                oldFront: item.front, 
                oldBack: item.back 
            }
          })}
        >
          <Text style={styles.cardFront}>{item.front}</Text>
          <Text style={styles.cardBack}>{item.back}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.deleteIconBtn} 
          onPress={() => deleteCard(item._id)}
        >
          <Text style={styles.deleteEmoji}>✕</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backBtn}>← BACK</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{name || "Study Stack"}</Text>
      </View>

      <FlatList
        data={cards}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={() => (
          <View>
            <TouchableOpacity 
              style={styles.addButton} 
              onPress={() => router.push({ pathname: '/study/add-card', params: { stackId: id } })}
            >
              <Text style={styles.addText}>+ ADD NEW CARD</Text>
            </TouchableOpacity>

            <View style={styles.modeContainer}>
              <TouchableOpacity 
                style={[styles.modeBtn, {backgroundColor: cards.length === 0 ? '#CCC' : '#FFADAD'}]} 
                onPress={cards.length === 0 ? undefined : () => router.push(`/game/${id}?mode=study`)}
                disabled={cards.length === 0}
              >
                <Text style={[styles.modeBtnText, {color: cards.length === 0 ? '#999' : '#FFF'}]}>FLASHCARDS</Text>
              </TouchableOpacity>
              
              {/* ✅ Updated to M/C MODE */}
              <TouchableOpacity 
                style={[styles.modeBtn, {backgroundColor: cards.length < 4 ? '#CCC' : '#9BFBC0'}]} 
                onPress={cards.length < 4 ? undefined : () => router.push(`/game/${id}?mode=exam`)}
                disabled={cards.length < 4}
              >
                <Text style={[styles.modeBtnText, {color: cards.length < 4 ? '#999' : '#FFF'}]}>M/C MODE</Text>
              </TouchableOpacity>
              
              {/* ✅ Updated to IDENTIFICATION */}
              <TouchableOpacity 
                style={[styles.modeBtn, {backgroundColor: cards.length === 0 ? '#CCC' : '#A0C4FF'}]} 
                onPress={cards.length === 0 ? undefined : () => router.push(`/game/${id}?mode=identification`)}
                disabled={cards.length === 0}
              >
                <Text style={[styles.modeBtnText, {color: cards.length === 0 ? '#999' : '#FFF'}]}>IDENTIFICATION</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        renderItem={renderCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6', paddingHorizontal: 20 },
  header: { marginTop: 60, marginBottom: 30, flexDirection: 'row', alignItems: 'center' },
  backBtn: { color: '#CCC', fontWeight: '900', fontSize: 12, marginRight: 15 },
  title: { fontSize: 24, fontWeight: '900', color: '#2D3436', flex: 1 },
  
  addButton: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: '#FFF',
    borderStyle: 'dashed',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    alignItems: 'center',
    marginBottom: 20,
  },
  addText: { color: '#BDBDBD', fontWeight: '900', fontSize: 14, letterSpacing: 1 },

  modeContainer: { flexDirection: 'row', gap: 8, marginBottom: 30 },
  modeBtn: { flex: 1, paddingVertical: 18, borderRadius: 15, alignItems: 'center', elevation: 3 },
  modeBtnText: { color: '#FFF', fontWeight: '900', fontSize: 8.5, letterSpacing: 0.2 },

  listContent: { paddingBottom: 50 },
  card: {
    flexDirection: 'row',
    padding: 22,
    borderRadius: 25,
    marginBottom: 15,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  cardContent: { flex: 1 },
  cardFront: { fontSize: 18, fontWeight: '900', color: '#2D3436', marginBottom: 4 },
  cardBack: { fontSize: 14, fontWeight: '600', color: 'rgba(0,0,0,0.3)' },
  
  deleteIconBtn: {
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.4)',
    borderRadius: 12,
    marginLeft: 10,
  },
  deleteEmoji: { fontSize: 12, color: '#FF7675', fontWeight: 'bold' },
});