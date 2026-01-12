import { Audio } from 'expo-av';
import axios from 'axios';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

const { width } = Dimensions.get('window');
const API_BASE_URL = 'http://192.168.18.38:3002/api';
const PASTELS = {
  blue: '#E3F2FD',
  pink: '#FCE4EC',
  green: '#E8F5E9',
  orange: '#FFF3E0',
  purple: '#F3E5F5',
  primary: '#6C5CE7',
  background: '#FAF9F6'
};

export default function GameScreen() {
  const { id, mode } = useLocalSearchParams();
  const router = useRouter();
  
  const [cards, setCards] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [isFlipped, setIsFlipped] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(10);
  const [gameStarted, setGameStarted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const feedbackOpacity = useRef(new Animated.Value(0)).current;
  const flipAnim = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0)).current;
  const timerInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const scoreSound = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    loadScoreSound();
    return () => {
      if (scoreSound.current) {
        scoreSound.current.unloadAsync();
      }
    };
  }, []);

  const loadScoreSound = async () => {
    try {
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/bgm/score.mp3'),
        { shouldPlay: false, volume: 1.0 }
      );
      scoreSound.current = sound;
    } catch (e) {
      console.log('Score sound load error:', e);
    }
  };

  const playScoreSound = async () => {
    try {
      if (scoreSound.current) {
        await scoreSound.current.replayAsync();
      }
    } catch (e) {
      console.log('Score sound play error:', e);
    }
  };

  useEffect(() => { 
    fetchCards(); 
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      return () => {
        setShowSuccess(false);
        modalScale.setValue(0);
        stopTimer();
        setGameStarted(false);
        setCurrentIndex(0);
        setScore(0);
        setUserInput('');
        setIsFlipped(false);
        setFeedback(null);
      };
    }, [])
  );

  useEffect(() => {
    if (cards.length > 0 && !gameStarted) {
      setGameStarted(true);
    }
  }, [cards]);

  useEffect(() => {
    if (mode === 'identification' && !showSuccess && cards.length > 0) {
      startTimer();
    }
    return () => stopTimer();
  }, [currentIndex, cards, mode, showSuccess]);

  useEffect(() => {
    if (mode === 'exam' && cards.length > 0) {
      generateOptions();
    }
  }, [currentIndex, cards]);

  const fetchCards = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get(`${API_BASE_URL}/stacks/${id}`);
      if (!res.data.cards || res.data.cards.length === 0) {
        setError('No cards found in this stack');
        return;
      }
      setCards(res.data.cards);
    } catch (e: any) {
      if (e.response?.status === 404) {
        setError('Stack not found');
      } else if (e.code === 'NETWORK_ERROR' || !e.response) {
        setError('No internet connection');
      } else {
        setError('Failed to load cards');
      }
    } finally {
      setLoading(false);
    }
  };

  const generateOptions = () => {
    if (!cards[currentIndex]) return;
    const correct = cards[currentIndex].back;
    let others = cards.filter((_, index) => index !== currentIndex).map(c => c.back);
    
    if (others.length < 3) {
      // If not enough cards for proper multiple choice, add generic options
      const genericOptions = ['Option A', 'Option B', 'Option C'];
      others = [...others, ...genericOptions].slice(0, 3);
    } else {
      others = others.sort(() => 0.5 - Math.random()).slice(0, 3);
    }
    
    const finalOptions = [...others, correct].sort(() => 0.5 - Math.random());
    setOptions(finalOptions);
  };

  const startTimer = () => {
    stopTimer();
    setTimeLeft(10);
    timerInterval.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          stopTimer();
          nextCard(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    if (timerInterval.current) clearInterval(timerInterval.current);
  };

  const showFeedback = (isCorrect: boolean) => {
    setFeedback(isCorrect ? "✅ GOT IT!" : "❌ MISSED");
    Animated.sequence([
      Animated.timing(feedbackOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(600),
      Animated.timing(feedbackOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => setFeedback(null));
  };

  const handleFinish = () => {
    stopTimer();
    playScoreSound();
    setShowSuccess(true);
    Animated.spring(modalScale, { 
      toValue: 1, 
      friction: 5, 
      tension: 40, 
      useNativeDriver: true 
    }).start();
  };

  const nextCard = (isCorrect: boolean) => {
    try {
      setTotalAnswered(prev => prev + 1);
      if (isCorrect) {
        setScore(prev => prev + 1);
        setCorrectAnswers(prev => prev + 1);
      } else {
        setScore(0);
      }
      showFeedback(isCorrect);
      setTimeout(() => {
        if (currentIndex < cards.length - 1) {
          setIsFlipped(false);
          flipAnim.setValue(0);
          setUserInput('');
          setCurrentIndex(currentIndex + 1);
        } else {
          handleFinish();
        }
      }, 400);
    } catch (e) {
      setError('Game error occurred');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.loadingText}>Loading cards...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={fetchCards}>
          <Text style={styles.retryText}>RETRY</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>GO BACK</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (cards.length === 0) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.errorText}>No cards available</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>GO BACK</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentCard = cards[currentIndex];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <View style={styles.header}>
        <View>
          <Text style={styles.progressText}>STREAK: {score}</Text>
          {mode === 'identification' && (
            <Text style={[styles.timerText, { color: timeLeft <= 3 ? '#FF7675' : '#6C5CE7' }]}>
              {timeLeft}s remaining
            </Text>
          )}
        </View>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.exitBtn}>QUIT</Text>
        </TouchableOpacity>
      </View>

      {feedback && (
        <Animated.View style={[styles.feedbackContainer, { opacity: feedbackOpacity }]}>
          <Text style={[styles.feedbackLabel, { color: feedback.includes('✅') ? '#00B894' : '#FF7675' }]}>
            {feedback}
          </Text>
        </Animated.View>
      )}

      <View style={styles.gameContent}>
        {mode === 'study' && (
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={() => {
              Animated.spring(flipAnim, { 
                toValue: isFlipped ? 0 : 180, 
                useNativeDriver: true 
              }).start();
              setIsFlipped(!isFlipped);
            }}
          >
            <Animated.View style={[
              styles.gameCard, 
              { 
                backgroundColor: PASTELS.blue, 
                transform: [{ 
                  rotateY: flipAnim.interpolate({ 
                    inputRange: [0, 180], 
                    outputRange: ['0deg', '180deg'] 
                  }) 
                }] 
              }
            ]}>
              {!isFlipped ? (
                <Text style={styles.cardText}>{currentCard.front}</Text>
              ) : (
                <View style={{ transform: [{ rotateY: '180deg' }] }}>
                  <Text style={[styles.cardText, { color: PASTELS.primary }]}>
                    {currentCard.back}
                  </Text>
                </View>
              )}
            </Animated.View>
            <View style={styles.controls}>
              <TouchableOpacity 
                style={[styles.checkBtn, { backgroundColor: '#FFADAD' }]} 
                onPress={() => nextCard(false)}
              >
                <Text style={styles.btnLabel}>MISSED</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.checkBtn, { backgroundColor: '#9BFBC0' }]} 
                onPress={() => nextCard(true)}
              >
                <Text style={styles.btnLabel}>GOT IT!</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}

        {mode === 'exam' && (
          <>
            <View style={[styles.gameCard, { backgroundColor: PASTELS.purple, height: 200, marginBottom: 20 }]}>
              <Text style={styles.cardText}>{currentCard.front}</Text>
            </View>
            <View style={styles.optionsContainer}>
              {options.map((opt, i) => (
                <TouchableOpacity 
                  key={i} 
                  style={[
                    styles.optionBtn, 
                    { backgroundColor: i % 2 === 0 ? PASTELS.pink : PASTELS.green }
                  ]} 
                  onPress={() => nextCard(opt === currentCard.back)}
                >
                  <Text style={styles.optionText}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {mode === 'identification' && (
          <>
            <View style={[styles.gameCard, { backgroundColor: PASTELS.orange }]}>
              <Text style={styles.cardText}>{currentCard.front}</Text>
            </View>
            <TextInput 
              style={styles.input} 
              placeholder="Your answer..." 
              value={userInput} 
              onChangeText={setUserInput} 
              autoCorrect={false}
              placeholderTextColor="#BDBDBD"
            />
            <TouchableOpacity 
              style={styles.submitBtn} 
              onPress={() => {
                if (!userInput.trim()) {
                  setFeedback('❌ Please enter an answer');
                  Animated.sequence([
                    Animated.timing(feedbackOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
                    Animated.delay(1000),
                    Animated.timing(feedbackOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
                  ]).start(() => setFeedback(null));
                  return;
                }
                nextCard(
                  userInput.toLowerCase().trim() === currentCard.back.toLowerCase().trim()
                );
              }}
            >
              <Text style={styles.btnLabel}>CHECK ANSWER</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {gameStarted && (
        <Modal visible={showSuccess} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <Animated.View style={[styles.modalBox, { transform: [{ scale: modalScale }] }]}>
              <Text style={styles.modalEmoji}>
                {score === cards.length ? '👑' : '✨'}
              </Text>
              <Text style={styles.modalTitle}>
                {score === cards.length ? 'PERFECT!' : 'FINISHED!'}
              </Text>
              <Text style={styles.modalSub}>
                Accuracy: {totalAnswered > 0 ? Math.round((correctAnswers / totalAnswered) * 100) : 0}%
              </Text>
              <TouchableOpacity 
                style={styles.modalBtn} 
                onPress={() => { 
                  setShowSuccess(false); 
                  modalScale.setValue(0);
                  router.push('/'); 
                }}
              >
                <Text style={styles.modalBtnText}>GO HOME</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF9F6',
    padding: 25
  },
  header: {
    marginTop: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  progressText: {
    color: '#B2BEC3',
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 1
  },
  timerText: {
    fontSize: 20,
    fontWeight: '900',
    marginTop: 5
  },
  exitBtn: {
    fontSize: 12,
    color: '#B2BEC3',
    fontWeight: '900',
    letterSpacing: 1
  },
  gameContent: {
    flex: 1,
    justifyContent: 'center'
  },
  gameCard: {
    height: 350,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 15
  },
  cardText: {
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
    color: '#2D3436'
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30
  },
  checkBtn: {
    width: width * 0.38,
    paddingVertical: 20,
    borderRadius: 25,
    alignItems: 'center',
    elevation: 5
  },
  btnLabel: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: 1
  },
  optionsContainer: {
    gap: 12
  },
  optionBtn: {
    padding: 22,
    borderRadius: 25,
    elevation: 4,
    alignItems: 'center'
  },
  optionText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2D3436'
  },
  input: {
    backgroundColor: '#FFF',
    borderRadius: 25,
    padding: 22,
    marginTop: 25,
    fontSize: 18,
    fontWeight: '800',
    elevation: 4,
    textAlign: 'center',
    color: '#2D3436'
  },
  submitBtn: {
    backgroundColor: '#6C5CE7',
    padding: 22,
    borderRadius: 25,
    marginTop: 20,
    alignItems: 'center',
    elevation: 5
  },
  feedbackContainer: {
    position: 'absolute',
    top: 130,
    alignSelf: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 50,
    elevation: 15,
    zIndex: 100
  },
  feedbackLabel: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(45, 52, 54, 0.7)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalBox: {
    width: '85%',
    backgroundColor: '#FFF',
    borderRadius: 45,
    padding: 40,
    alignItems: 'center',
    elevation: 25
  },
  modalEmoji: {
    fontSize: 80,
    marginBottom: 10
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#2D3436',
    letterSpacing: 1
  },
  modalSub: {
    fontSize: 18,
    color: '#B2BEC3',
    marginVertical: 20,
    fontWeight: '800'
  },
  modalBtn: {
    backgroundColor: '#6C5CE7',
    width: '100%',
    padding: 20,
    borderRadius: 25
  },
  modalBtnText: {
    color: '#FFF',
    textAlign: 'center',
    fontWeight: '900',
    fontSize: 16,
    letterSpacing: 1
  },
  loadingText: {
    fontSize: 18,
    color: '#6C5CE7',
    fontWeight: '800'
  },
  errorText: {
    fontSize: 18,
    color: '#FF7675',
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 20
  },
  retryBtn: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 10
  },
  retryText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 14
  },
  backBtn: {
    backgroundColor: '#B2BEC3',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25
  },
  backText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 14
  }
});