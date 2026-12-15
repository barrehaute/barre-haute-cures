import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const STORAGE_KEY = '@barre_haute_cure_v1';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const getTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getDateForDay = (startDateStr, dayNum) => {
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const d = new Date(sy, sm - 1, sd + (dayNum - 1));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export default function App() {
  const [cure, setCure] = useState(null);
  const [titleInput, setTitleInput] = useState('');
  const [durationInput, setDurationInput] = useState(7);
  const [hourInput, setHourInput] = useState(20);
  const [minuteInput, setMinuteInput] = useState(30);

  useEffect(() => {
    loadCure();
  }, []);

  const loadCure = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        setCure(JSON.parse(saved));
      }
    } catch (e) {
      console.log('Erreur lecture sauvegarde:', e);
    }
  };

  const saveCure = async (newCure) => {
    setCure(newCure);
    try {
      if (newCure) {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newCure));
      } else {
        await AsyncStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.log('Erreur écriture sauvegarde:', e);
    }
  };

  const scheduleDailyReminder = async (title, hour, minute) => {
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('daily-cure', {
          name: 'Rappel quotidien de cure',
          importance: Notifications.AndroidImportance.HIGH,
        });
      }

      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Notifications bloquées',
          'Autorise les notifications pour Expo Go dans les réglages Android pour recevoir ton rappel quotidien.'
        );
        return;
      }

      await Notifications.cancelAllScheduledNotificationsAsync();

      const trigger = Notifications.SchedulableTriggerInputTypes?.DAILY
        ? {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
          }
        : {
            hour,
            minute,
            repeats: true,
          };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Barre Haute — Point quotidien',
          body: `As-tu tenu ta cure aujourd'hui : ${title} ?`,
          sound: true,
        },
        trigger,
      });
    } catch (e) {
      console.log('Erreur programmation notif:', e);
    }
  };

  const handleStartCure = async () => {
    const cleanTitle = titleInput.trim();
    if (!cleanTitle) {
      Alert.alert('Titre manquant', 'Entre le nom de ta cure (ex. Zéro énervement).');
      return;
    }

    const newCure = {
      title: cleanTitle,
      duration: durationInput,
      hour: hourInput,
      minute: minuteInput,
      startDate: getTodayKey(),
      completedDays: [],
    };

    await scheduleDailyReminder(cleanTitle, hourInput, minuteInput);
    await saveCure(newCure);
  };

  const handleToggleToday = async () => {
    if (!cure) return;
    const today = getTodayKey();
    const alreadyDone = cure.completedDays.includes(today);
    const updatedDays = alreadyDone
      ? cure.completedDays.filter((d) => d !== today)
      : [...cure.completedDays, today];

    await saveCure({
      ...cure,
      completedDays: updatedDays,
    });
  };

  const handleTestNotification = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission requise', 'Active les notifications dans les paramètres Android.');
        return;
      }

      const trigger = Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL
        ? {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 3,
          }
        : {
            seconds: 3,
          };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Barre Haute — Test de rappel',
          body: `As-tu tenu ta cure : ${cure.title} ?`,
          sound: true,
        },
        trigger,
      });
      Alert.alert('Test lancé', 'Verrouille ton écran : la notification arrive dans 3 secondes.');
    } catch (e) {
      Alert.alert('Info', 'Impossible de lancer le test sur cet appareil.');
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Nouvelle cure ?',
      'Cela effacera la progression actuelle et le rappel programmé.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Réinitialiser',
          style: 'destructive',
          onPress: async () => {
            try {
              await Notifications.cancelAllScheduledNotificationsAsync();
            } catch (e) {}
            setTitleInput('');
            await saveCure(null);
          },
        },
      ]
    );
  };

  const formatTime = (h, m) =>
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  if (!cure) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
        <Text style={styles.brand}>BARRE HAUTE</Text>
        <Text style={styles.heading}>Nouvelle cure</Text>
        <Text style={styles.subtitle}>
          Un engagement simple, une notification chaque soir, zéro friction.
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>1. Ton engagement quotidien</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex. Zéro énervement, Lire 20 pages..."
            placeholderTextColor="#6B7280"
            value={titleInput}
            onChangeText={setTitleInput}
          />

          <Text style={styles.label}>2. Durée de la cure</Text>
          <View style={styles.row}>
            {[7, 30].map((days) => (
              <TouchableOpacity
                key={days}
                style={[
                  styles.choiceBtn,
                  durationInput === days && styles.choiceBtnActive,
                ]}
                onPress={() => setDurationInput(days)}
              >
                <Text
                  style={[
                    styles.choiceText,
                    durationInput === days && styles.choiceTextActive,
                  ]}
                >
                  {days} jours
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>3. Heure du rappel quotidien</Text>
          <View style={styles.timeBox}>
            <View style={styles.timeColumn}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setHourInput((h) => (h + 1) % 24)}
              >
                <Text style={styles.stepText}>+</Text>
              </TouchableOpacity>
              <Text style={styles.timeValue}>
                {String(hourInput).padStart(2, '0')}h
              </Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setHourInput((h) => (h + 23) % 24)}
              >
                <Text style={styles.stepText}>-</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.timeColon}>:</Text>

            <View style={styles.timeColumn}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setMinuteInput((m) => (m + 5) % 60)}
              >
                <Text style={styles.stepText}>+</Text>
              </TouchableOpacity>
              <Text style={styles.timeValue}>
                {String(minuteInput).padStart(2, '0')}
              </Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setMinuteInput((m) => (m + 55) % 60)}
              >
                <Text style={styles.stepText}>-</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleStartCure}>
          <Text style={styles.primaryBtnText}>Lancer la cure</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  const todayKey = getTodayKey();
  const isTodayDone = cure.completedDays.includes(todayKey);
  const completedCount = cure.completedDays.length;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
      <View style={styles.topBar}>
        <Text style={styles.brand}>BARRE HAUTE</Text>
        <Text style={styles.badge}>
          Rappel {formatTime(cure.hour, cure.minute)}
        </Text>
      </View>

      <Text style={styles.heading}>{cure.title}</Text>
      <Text style={styles.counter}>
        {completedCount} / {cure.duration} jours validés
      </Text>

      <View style={styles.card}>
        <View style={styles.grid}>
          {Array.from({ length: cure.duration }, (_, idx) => {
            const dayNum = idx + 1;
            const dateKey = getDateForDay(cure.startDate, dayNum);
            const isDone = cure.completedDays.includes(dateKey);
            const isToday = dateKey === todayKey;
            const isMissed = !isDone && dateKey < todayKey;

            return (
              <View
                key={dayNum}
                style={[
                  styles.dayCell,
                  isDone && styles.dayCellDone,
                  isToday && !isDone && styles.dayCellToday,
                  isMissed && styles.dayCellMissed,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    isDone && styles.dayTextDone,
                  ]}
                >
                  {dayNum}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.primaryBtn,
          isTodayDone && styles.primaryBtnDone,
        ]}
        onPress={handleToggleToday}
      >
        <Text style={styles.primaryBtnText}>
          {isTodayDone ? 'Validé pour aujourd’hui ✓' : 'J’ai tenu aujourd’hui'}
        </Text>
      </TouchableOpacity>

      <View style={styles.footerActions}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleTestNotification}>
          <Text style={styles.secondaryBtnText}>Tester la notif (3 s)</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.ghostBtn} onPress={handleReset}>
          <Text style={styles.ghostBtnText}>Nouvelle cure</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0F1115',
    paddingHorizontal: 22,
    paddingTop: 56,
    paddingBottom: 36,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  badge: {
    color: '#D1D5DB',
    backgroundColor: '#1F2430',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    fontSize: 12,
    fontWeight: '600',
  },
  heading: {
    color: '#F9FAFB',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 10,
  },
  subtitle: {
    color: '#9CA3AF',
    fontSize: 15,
    marginTop: 6,
    marginBottom: 22,
    lineHeight: 21,
  },
  counter: {
    color: '#10B981',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#181B22',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 22,
  },
  label: {
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#0F1115',
    color: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2E3442',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  choiceBtn: {
    flex: 1,
    backgroundColor: '#0F1115',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2E3442',
  },
  choiceBtnActive: {
    borderColor: '#F97316',
    backgroundColor: '#261912',
  },
  choiceText: {
    color: '#9CA3AF',
    fontWeight: '700',
    fontSize: 15,
  },
  choiceTextActive: {
    color: '#F97316',
  },
  timeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 8,
  },
  timeColumn: {
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    backgroundColor: '#262B36',
    width: 48,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    color: '#F9FAFB',
    fontSize: 20,
    fontWeight: '700',
  },
  timeValue: {
    color: '#F9FAFB',
    fontSize: 24,
    fontWeight: '800',
  },
  timeColon: {
    color: '#6B7280',
    fontSize: 24,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  dayCell: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#232834',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2F3646',
  },
  dayCellToday: {
    borderColor: '#F97316',
    borderWidth: 2,
  },
  dayCellDone: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  dayCellMissed: {
    backgroundColor: '#2D1A1E',
    borderColor: '#7F1D1D',
  },
  dayText: {
    color: '#D1D5DB',
    fontWeight: '700',
    fontSize: 14,
  },
  dayTextDone: {
    color: '#06281E',
    fontWeight: '800',
  },
  primaryBtn: {
    backgroundColor: '#F97316',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryBtnDone: {
    backgroundColor: '#10B981',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  footerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    gap: 12,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#181B22',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2E3442',
  },
  secondaryBtnText: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '600',
  },
  ghostBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  ghostBtnText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '600',
  },
});