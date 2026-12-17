import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  Platform,
  StatusBar,
  Linking,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const STORAGE_KEY = '@barre_haute_v2';

const TAGS = [
  {
    id: 'corps',
    label: 'Corps',
    icon: '💪',
    color: '#EAB308',
    bgTint: '#29220F',
    description: 'Force, endurance, sommeil et vitalité physique au quotidien.',
  },
  {
    id: 'esprit',
    label: 'Esprit',
    icon: '🧠',
    color: '#38BDF8',
    bgTint: '#0F2330',
    description: 'Langues, lecture, mémoire et clarté intellectuelle.',
  },
  {
    id: 'maitrise',
    label: 'Maîtrise',
    icon: '⚡',
    color: '#A855F7',
    bgTint: '#221333',
    description: 'Projets, code, écriture et compétences concrètes.',
  },
  {
    id: 'social',
    label: 'Social',
    icon: '💬',
    color: '#10B981',
    bgTint: '#0E2920',
    description: 'Écoute, prise de parole, relations et présence aux autres.',
  },
  {
    id: 'courage',
    label: 'Courage',
    icon: '🦁',
    color: '#F97316',
    bgTint: '#2B180D',
    description:
      "Sang-froid, audace et bienveillance : agir avec justesse et humanité, même dans l'inconfort.",
  },
];

const JOURNAL_PROMPTS = [
  "Qu'est-ce qui a été le plus satisfaisant ou le plus difficile aujourd'hui ?",
  'Quelle petite victoire retiens-tu de cette séance ?',
  'Comment as-tu maintenu la barre haute malgré la fatigue ou les imprévus ?',
  "Qu'as-tu appris sur toi ou sur ta méthode aujourd'hui ?",
  'Quelle règle simple vas-tu garder pour demain ?',
];

const REWARD_TIERS = [
  { label: 'Élan Solide', xp: 15, weight: 45, emoji: '✨' },
  { label: "Coup d'Accélérateur", xp: 25, weight: 30, emoji: '🔥' },
  { label: 'Flamme Barre Haute', xp: 40, weight: 18, emoji: '⚡' },
  { label: 'JACKPOT LÉGENDAIRE', xp: 75, weight: 7, emoji: '👑' },
];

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

const getYesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const shiftDateKey = (dateStr, deltaDays) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
};

const rollDailyReward = () => {
  const totalWeight = REWARD_TIERS.reduce((sum, t) => sum + t.weight, 0);
  let r = Math.random() * totalWeight;
  for (const tier of REWARD_TIERS) {
    if (r < tier.weight) return tier;
    r -= tier.weight;
  }
  return REWARD_TIERS[0];
};

export default function App() {
  const [cures, setCures] = useState([]);
  const [archivedXp, setArchivedXp] = useState({
    corps: 0,
    esprit: 0,
    maitrise: 0,
    social: 0,
    courage: 0,
  });
  const [reminder, setReminder] = useState({
    enabled: true,
    hour: 20,
    minute: 30,
  });

  // Navigation: 'home' | 'create' | 'tag'
  const [screen, setScreen] = useState('home');
  const [selectedTagId, setSelectedTagId] = useState('courage');

  // Formulaire Nouvelle Cure
  const [formMode, setFormMode] = useState('simple'); // 'simple' | 'rpg'
  const [formTitle, setFormTitle] = useState('');
  const [formTagId, setFormTagId] = useState('esprit');
  const [formSimpleDays, setFormSimpleDays] = useState(7);
  const [formCustomDays, setFormCustomDays] = useState('21');
  const [formTrackingType, setFormTrackingType] = useState('check'); // 'check' | 'numeric'
  const [formUnit, setFormUnit] = useState('pages');

  // Modales
  const [numericModalCureId, setNumericModalCureId] = useState(null);
  const [numericInputVal, setNumericInputVal] = useState('');

  const [rewardModalState, setRewardModalState] = useState(null); // { cureId, date, justCompleted }
  const [journalDraft, setJournalDraft] = useState('');
  const [rolledRewardBanner, setRolledRewardBanner] = useState(null);

  const [menuCureId, setMenuCureId] = useState(null);
  const [bilanCureId, setBilanCureId] = useState(null);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);

  useEffect(() => {
    loadState();
  }, []);

  const loadState = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.cures) setCures(parsed.cures);
        if (parsed.archivedXp) setArchivedXp(parsed.archivedXp);
        if (parsed.reminder) setReminder(parsed.reminder);
      }
    } catch (e) {
      console.log('Erreur chargement:', e);
    }
  };

  const persistState = async (nextCures, nextArchivedXp = archivedXp, nextReminder = reminder) => {
    setCures(nextCures);
    setArchivedXp(nextArchivedXp);
    setReminder(nextReminder);
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          cures: nextCures,
          archivedXp: nextArchivedXp,
          reminder: nextReminder,
        })
      );
    } catch (e) {
      console.log('Erreur sauvegarde:', e);
    }
  };

  const scheduleGlobalReminder = async (nextReminder) => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!nextReminder.enabled) return;

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('daily-barre-haute', {
          name: 'Point quotidien Barre Haute',
          importance: Notifications.AndroidImportance.HIGH,
        });
      }

      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Notifications bloquées',
          'Active les notifications pour Expo Go dans les réglages Android pour recevoir ton rappel quotidien.'
        );
        return;
      }

      const trigger = Notifications.SchedulableTriggerInputTypes?.DAILY
        ? {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: nextReminder.hour,
            minute: nextReminder.minute,
          }
        : {
            hour: nextReminder.hour,
            minute: nextReminder.minute,
            repeats: true,
          };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Barre Haute — Point quotidien',
          body: 'Valide tes cures du jour et fais grimper tes statistiques.',
          sound: true,
        },
        trigger,
      });
    } catch (e) {
      console.log('Erreur notification:', e);
    }
  };

  const handleTestNotification = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission requise', 'Autorise les notifications dans Android.');
        return;
      }
      const trigger = Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL
        ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3 }
        : { seconds: 3 };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Barre Haute — Test de rappel',
          body: 'Ton rappel quotidien global fonctionne parfaitement.',
          sound: true,
        },
        trigger,
      });
      Alert.alert('Test lancé', 'Verrouille ton écran : la notif arrive dans 3 secondes.');
    } catch (e) {
      Alert.alert('Info', 'Impossible de tester les notifications sur cet appareil.');
    }
  };

  // Calcul du Momentum global (jours consécutifs sans perte d'XP en cas de pause)
  const computeMomentum = () => {
    const allDates = new Set();
    cures.forEach((c) => c.logs.forEach((l) => allDates.add(l.date)));
    const today = getTodayKey();
    const yesterday = getYesterdayKey();

    let cursor = allDates.has(today) ? today : allDates.has(yesterday) ? yesterday : null;
    let streak = 0;
    while (cursor && allDates.has(cursor)) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    }

    let multiplier = 1.0;
    if (streak >= 7) multiplier = 2.0;
    else if (streak >= 5) multiplier = 1.5;
    else if (streak >= 3) multiplier = 1.2;

    return { streak, multiplier };
  };

  // Calcul de l'XP par Tag (toujours conservée)
  const computeTagXpMap = () => {
    const map = { ...archivedXp };
    cures.forEach((c) => {
      const sum = c.logs.reduce((acc, l) => acc + (l.xpEarned || 0) + (l.bonusXp || 0), 0);
      map[c.tagId] = (map[c.tagId] || 0) + sum;
    });
    return map;
  };

  const getTagObj = (tagId) => TAGS.find((t) => t.id === tagId) || TAGS[0];

  const handleCreateCure = async () => {
    const cleanTitle = formTitle.trim();
    if (!cleanTitle) {
      Alert.alert('Titre manquant', 'Donne un nom à ta cure.');
      return;
    }

    let targetDays = formSimpleDays;
    let trackingType = 'check';
    let unit = '';

    if (formMode === 'rpg') {
      const parsedDays = parseInt(formCustomDays, 10);
      if (isNaN(parsedDays) || parsedDays < 1 || parsedDays > 365) {
        Alert.alert('Durée invalide', 'Choisis une durée entre 1 et 365 jours.');
        return;
      }
      targetDays = parsedDays;
      trackingType = formTrackingType;
      if (trackingType === 'numeric') {
        unit = formUnit.trim() || 'unités';
      }
    }

    const newCure = {
      id: String(Date.now()),
      title: cleanTitle,
      tagId: formTagId,
      mode: formMode,
      targetDays,
      trackingType,
      unit,
      status: 'active',
      createdAt: getTodayKey(),
      completedAt: null,
      logs: [],
    };

    const nextCures = [newCure, ...cures];
    await persistState(nextCures);
    if (reminder.enabled && cures.length === 0) {
      await scheduleGlobalReminder(reminder);
    }

    setFormTitle('');
    setScreen('home');
  };

  const recordValidation = async (cureId, numericValue = 1) => {
    const today = getTodayKey();
    const { multiplier } = computeMomentum();
    const baseXp = Math.round(20 * multiplier);
    let justCompleted = false;

    const nextCures = cures.map((c) => {
      if (c.id !== cureId) return c;
      const existingIdx = c.logs.findIndex((l) => l.date === today);

      if (existingIdx >= 0) {
        // Mise à jour autorisée jusqu'à minuit (ex: correction de chiffre)
        const updatedLogs = [...c.logs];
        updatedLogs[existingIdx] = {
          ...updatedLogs[existingIdx],
          value: numericValue,
        };
        return { ...c, logs: updatedLogs };
      }

      const nextDayNumber = c.logs.length + 1;
      const prompt = JOURNAL_PROMPTS[(nextDayNumber - 1) % JOURNAL_PROMPTS.length];
      const newLog = {
        dayNumber: nextDayNumber,
        date: today,
        value: numericValue,
        xpEarned: baseXp,
        bonusXp: 0,
        bonusOpened: false,
        prompt,
        note: '',
      };

      const updatedLogs = [...c.logs, newLog];
      const reachedGoal = updatedLogs.length >= c.targetDays;
      if (reachedGoal) justCompleted = true;

      return {
        ...c,
        logs: updatedLogs,
        status: reachedGoal ? 'completed' : 'active',
        completedAt: reachedGoal ? today : null,
      };
    });

    await persistState(nextCures);

    const updatedCure = nextCures.find((c) => c.id === cureId);
    const todayLog = updatedCure?.logs.find((l) => l.date === today);
    setJournalDraft(todayLog?.note || '');
    setRolledRewardBanner(null);
    setRewardModalState({ cureId, date: today, justCompleted });
  };

  const handlePressValidate = (cure) => {
    const today = getTodayKey();
    const todayLog = cure.logs.find((l) => l.date === today);

    if (todayLog) {
      // Déjà validé aujourd'hui : ouvre le coffre / journal du jour
      setJournalDraft(todayLog.note || '');
      setRolledRewardBanner(null);
      setRewardModalState({
        cureId: cure.id,
        date: today,
        justCompleted: cure.status === 'completed',
      });
      return;
    }

    if (cure.trackingType === 'numeric') {
      setNumericInputVal('');
      setNumericModalCureId(cure.id);
    } else {
      recordValidation(cure.id, 1);
    }
  };

  const handleConfirmNumeric = () => {
    const val = parseFloat(numericInputVal.replace(',', '.'));
    if (isNaN(val) || val <= 0) {
      Alert.alert('Valeur invalide', 'Entre un nombre supérieur à 0.');
      return;
    }
    const targetId = numericModalCureId;
    setNumericModalCureId(null);
    recordValidation(targetId, val);
  };

  const handleRollDailyBonus = async () => {
    if (!rewardModalState) return;
    const { cureId, date } = rewardModalState;
    const reward = rollDailyReward();

    const nextCures = cures.map((c) => {
      if (c.id !== cureId) return c;
      const updatedLogs = c.logs.map((l) => {
        if (l.date !== date || l.bonusOpened) return l;
        return {
          ...l,
          bonusOpened: true,
          bonusXp: reward.xp,
        };
      });
      return { ...c, logs: updatedLogs };
    });

    await persistState(nextCures);
    setRolledRewardBanner(reward);
  };

  const handleSaveJournalAndClose = async () => {
    if (!rewardModalState) return;
    const { cureId, date, justCompleted } = rewardModalState;

    const nextCures = cures.map((c) => {
      if (c.id !== cureId) return c;
      const updatedLogs = c.logs.map((l) =>
        l.date === date ? { ...l, note: journalDraft.trim() } : l
      );
      return { ...c, logs: updatedLogs };
    });

    await persistState(nextCures);
    setRewardModalState(null);

    if (justCompleted) {
      setBilanCureId(cureId);
    }
  };

  const handleAbandonCure = (cure) => {
    setMenuCureId(null);
    Alert.alert(
      'Abandonner cette cure ?',
      `« ${cure.title} » sera retirée, mais tes points d'expérience déjà gagnés sur ${
        getTagObj(cure.tagId).label
      } restent acquis.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Abandonner',
          style: 'destructive',
          onPress: async () => {
            const earned = cure.logs.reduce(
              (acc, l) => acc + (l.xpEarned || 0) + (l.bonusXp || 0),
              0
            );
            const nextArchived = {
              ...archivedXp,
              [cure.tagId]: (archivedXp[cure.tagId] || 0) + earned,
            };
            const nextCures = cures.filter((c) => c.id !== cure.id);
            await persistState(nextCures, nextArchived);
          },
        },
      ]
    );
  };

  const buildJournalText = (cure) => {
    const tag = getTagObj(cure.tagId);
    const totalUnits = cure.logs.reduce((acc, l) => acc + (l.value || 0), 0);
    const totalXp = cure.logs.reduce(
      (acc, l) => acc + (l.xpEarned || 0) + (l.bonusXp || 0),
      0
    );

    const header = [
      `BARRE HAUTE — CARNET DE CURE`,
      `Cure : ${cure.title}`,
      `Attribut : ${tag.icon} ${tag.label} (${cure.mode === 'rpg' ? 'Mode RPG' : 'Mode Simple'})`,
      `Progression : ${cure.logs.length}/${cure.targetDays} jours (${Math.round(
        (cure.logs.length / cure.targetDays) * 100
      )}%)`,
      cure.trackingType === 'numeric' ? `Cumul total : ${totalUnits} ${cure.unit}` : null,
      `Expérience gagnée : +${totalXp} XP`,
      `----------------------------------------`,
      ``,
    ]
      .filter(Boolean)
      .join('\n');

    const entries = cure.logs
      .map((l) => {
        const valStr =
          cure.trackingType === 'numeric' ? ` — ${l.value} ${cure.unit}` : '';
        const noteStr = l.note
          ? `Question : ${l.prompt}\nNote : ${l.note}`
          : `(Aucune note écrite ce jour-là)`;
        return `Jour ${l.dayNumber}/${cure.targetDays} (${l.date})${valStr}\n${noteStr}`;
      })
      .join('\n\n');

    return `${header}${entries || 'Aucune entrée enregistrée.'}`;
  };

  const handleExportJournalEmail = async (cure) => {
    const subject = encodeURIComponent(`Barre Haute — Mon journal de cure : ${cure.title}`);
    const body = encodeURIComponent(buildJournalText(cure));
    const url = `mailto:?subject=${subject}&body=${body}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        await Share.share({
          title: `Journal Barre Haute — ${cure.title}`,
          message: buildJournalText(cure),
        });
      }
    } catch (e) {
      await Share.share({
        title: `Journal Barre Haute — ${cure.title}`,
        message: buildJournalText(cure),
      });
    }
  };

  const handleShareJournalText = async (cure) => {
    try {
      await Share.share({
        title: `Journal Barre Haute — ${cure.title}`,
        message: buildJournalText(cure),
      });
    } catch (e) {}
  };

  const formatTime = (h, m) =>
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  const todayKey = getTodayKey();
  const { streak, multiplier } = computeMomentum();
  const tagXpMap = computeTagXpMap();
  const activeCures = cures.filter((c) => c.status === 'active');

  const renderCureCard = (cure, isCompletedView = false) => {
    const tag = getTagObj(cure.tagId);
    const doneCount = cure.logs.length;
    const pct = Math.min(100, Math.round((doneCount / cure.targetDays) * 100));
    const isTodayDone = cure.logs.some((l) => l.date === todayKey);
    const totalUnits = cure.logs.reduce((acc, l) => acc + (l.value || 0), 0);
    const previewBlocks = Math.min(cure.targetDays, 30);

    return (
      <View
        key={cure.id}
        style={[
          styles.cureCard,
          { borderLeftColor: tag.color, borderLeftWidth: 4 },
          isCompletedView && styles.cureCardCompleted,
        ]}
      >
        <View style={styles.cureHeader}>
          <View style={styles.cureTagRow}>
            <Text style={styles.cureTagPill}>
              {tag.icon} {tag.label}
            </Text>
            <Text style={styles.modePill}>
              {cure.mode === 'rpg' ? 'RPG' : 'Simple'}
            </Text>
            {isCompletedView && <Text style={styles.trophyPill}>🏆 Accomplie</Text>}
          </View>

          <TouchableOpacity
            style={styles.dotsBtn}
            onPress={() => setMenuCureId(cure.id)}
          >
            <Text style={styles.dotsText}>•••</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.cureTitle}>{cure.title}</Text>

        <View style={styles.progressRow}>
          <Text style={[styles.progressLabel, { color: tag.color }]}>
            {doneCount}/{cure.targetDays} jours • {pct} %
          </Text>
          {cure.trackingType === 'numeric' && (
            <Text style={styles.unitTotal}>
              {totalUnits} {cure.unit} cumulés
            </Text>
          )}
        </View>

        <View style={styles.barTrack}>
          <View
            style={[
              styles.barFill,
              { width: `${pct}%`, backgroundColor: tag.color },
            ]}
          />
        </View>

        <View style={styles.miniGrid}>
          {Array.from({ length: previewBlocks }, (_, i) => {
            const filled = i < doneCount;
            return (
              <View
                key={i}
                style={[
                  styles.miniBlock,
                  filled && { backgroundColor: tag.color, borderColor: tag.color },
                ]}
              />
            );
          })}
          {cure.targetDays > 30 && (
            <Text style={styles.moreBlocksText}>+{cure.targetDays - 30}</Text>
          )}
        </View>

        {!isCompletedView ? (
          <TouchableOpacity
            style={[
              styles.validateBtn,
              { backgroundColor: isTodayDone ? '#1F2937' : tag.color },
              isTodayDone && { borderWidth: 1, borderColor: tag.color },
            ]}
            onPress={() => handlePressValidate(cure)}
          >
            <Text
              style={[
                styles.validateBtnText,
                !isTodayDone && { color: '#0B0D11' },
                isTodayDone && { color: tag.color },
              ]}
            >
              {isTodayDone
                ? 'Validé aujourd’hui ✓ • Bonus & Journal'
                : cure.trackingType === 'numeric'
                ? `Saisir aujourd'hui (${cure.unit})`
                : 'J’ai tenu aujourd’hui'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.completedActionsRow}>
            <TouchableOpacity
              style={[styles.smallActionBtn, { borderColor: tag.color }]}
              onPress={() => setBilanCureId(cure.id)}
            >
              <Text style={[styles.smallActionText, { color: tag.color }]}>
                Carte Bilan
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.smallActionBtn}
              onPress={() => handleExportJournalEmail(cure)}
            >
              <Text style={styles.smallActionText}>✉️ Journal par email</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  // ========================
  // ÉCRAN : NOUVELLE CURE
  // ========================
  if (screen === 'create') {
    const selectedFormTag = getTagObj(formTagId);

    return (
      <ScrollView contentContainerStyle={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
        <TouchableOpacity onPress={() => setScreen('home')} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Retour à l'accueil</Text>
        </TouchableOpacity>

        <Text style={styles.brand}>BARRE HAUTE</Text>
        <Text style={styles.heading}>Nouvelle cure</Text>

        {/* Sélecteur Mode Simple / RPG */}
        <View style={styles.modeSwitchRow}>
          {[
            { id: 'simple', label: 'Mode Simple', sub: '7j ou 30j • 1 tap' },
            { id: 'rpg', label: 'Mode RPG', sub: 'Durée & unité libres' },
          ].map((m) => (
            <TouchableOpacity
              key={m.id}
              style={[
                styles.modeCard,
                formMode === m.id && styles.modeCardActive,
              ]}
              onPress={() => setFormMode(m.id)}
            >
              <Text
                style={[
                  styles.modeCardTitle,
                  formMode === m.id && { color: '#F97316' },
                ]}
              >
                {m.label}
              </Text>
              <Text style={styles.modeCardSub}>{m.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>1. Ton engagement</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex. Lire, Sport, Zéro énervement..."
            placeholderTextColor="#6B7280"
            value={formTitle}
            onChangeText={setFormTitle}
          />

          <Text style={styles.label}>2. Attribut de personnage</Text>
          <View style={styles.tagSelectGrid}>
            {TAGS.map((t) => {
              const active = formTagId === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[
                    styles.tagSelectChip,
                    active && { borderColor: t.color, backgroundColor: t.bgTint },
                  ]}
                  onPress={() => setFormTagId(t.id)}
                >
                  <Text style={styles.tagSelectIcon}>{t.icon}</Text>
                  <Text
                    style={[
                      styles.tagSelectLabel,
                      active && { color: t.color, fontWeight: '800' },
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View
            style={[
              styles.tagDescBox,
              { borderColor: selectedFormTag.color, backgroundColor: selectedFormTag.bgTint },
            ]}
          >
            <Text style={[styles.tagDescText, { color: '#F3F4F6' }]}>
              {selectedFormTag.icon} <Text style={{ fontWeight: '800' }}>{selectedFormTag.label} :</Text>{' '}
              {selectedFormTag.description}
            </Text>
          </View>

          <Text style={styles.label}>3. Durée cible (jours validés)</Text>
          {formMode === 'simple' ? (
            <View style={styles.row}>
              {[7, 30].map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[
                    styles.choiceBtn,
                    formSimpleDays === d && styles.choiceBtnActive,
                  ]}
                  onPress={() => setFormSimpleDays(d)}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      formSimpleDays === d && styles.choiceTextActive,
                    ]}
                  >
                    {d} jours
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="Nombre de jours (ex. 14, 45, 100)"
                placeholderTextColor="#6B7280"
                value={formCustomDays}
                onChangeText={setFormCustomDays}
              />
              <View style={styles.quickChipsRow}>
                {['7', '14', '21', '30', '60', '100'].map((preset) => (
                  <TouchableOpacity
                    key={preset}
                    style={styles.quickChip}
                    onPress={() => setFormCustomDays(preset)}
                  >
                    <Text style={styles.quickChipText}>{preset}j</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>4. Type de validation quotidienne</Text>
              <View style={styles.row}>
                {[
                  { id: 'check', label: 'Case simple' },
                  { id: 'numeric', label: 'Saisie chiffrée' },
                ].map((tp) => (
                  <TouchableOpacity
                    key={tp.id}
                    style={[
                      styles.choiceBtn,
                      formTrackingType === tp.id && styles.choiceBtnActive,
                    ]}
                    onPress={() => setFormTrackingType(tp.id)}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        formTrackingType === tp.id && styles.choiceTextActive,
                      ]}
                    >
                      {tp.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {formTrackingType === 'numeric' && (
                <View>
                  <Text style={styles.label}>Unité de mesure (texte libre)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ex. pages, chapitres, reps, pas, minutes..."
                    placeholderTextColor="#6B7280"
                    value={formUnit}
                    onChangeText={setFormUnit}
                  />
                </View>
              )}
            </View>
          )}
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateCure}>
          <Text style={styles.primaryBtnText}>Lancer cette cure</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ========================
  // ÉCRAN : PAGE D'UN TAG
  // ========================
  if (screen === 'tag') {
    const tag = getTagObj(selectedTagId);
    const totalXp = tagXpMap[tag.id] || 0;
    const level = Math.floor(totalXp / 100) + 1;
    const levelPct = totalXp % 100;

    const tagActiveCures = cures.filter(
      (c) => c.tagId === tag.id && c.status === 'active'
    );
    const tagCompletedCures = cures.filter(
      (c) => c.tagId === tag.id && c.status === 'completed'
    );

    return (
      <ScrollView contentContainerStyle={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
        <TouchableOpacity onPress={() => setScreen('home')} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Retour au cockpit</Text>
        </TouchableOpacity>

        <View
          style={[
            styles.tagHeroCard,
            { borderColor: tag.color, backgroundColor: tag.bgTint },
          ]}
        >
          <View style={styles.tagHeroTop}>
            <Text style={styles.tagHeroIcon}>{tag.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.tagHeroTitle, { color: tag.color }]}>
                {tag.label}
              </Text>
              <Text style={styles.tagHeroLevel}>
                Niveau {level} • {totalXp} XP cumulés
              </Text>
            </View>
          </View>

          <Text style={styles.tagHeroDesc}>{tag.description}</Text>

          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                { width: `${levelPct}%`, backgroundColor: tag.color },
              ]}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          Cures en cours ({tagActiveCures.length})
        </Text>
        {tagActiveCures.length === 0 ? (
          <Text style={styles.emptyHint}>
            Aucune cure active dans cet attribut pour le moment.
          </Text>
        ) : (
          tagActiveCures.map((c) => renderCureCard(c, false))
        )}

        <Text style={[styles.sectionTitle, { marginTop: 22 }]}>
          Salle des trophées — Accomplies 🏆 ({tagCompletedCures.length})
        </Text>
        {tagCompletedCures.length === 0 ? (
          <Text style={styles.emptyHint}>
            Tes cures terminées à 100 % viendront se ranger ici avec leur trophée et leur journal exportable.
          </Text>
        ) : (
          tagCompletedCures.map((c) => renderCureCard(c, true))
        )}
      </ScrollView>
    );
  }

  // ========================
  // ÉCRAN : ACCUEIL (COCKPIT)
  // ========================
  const menuCure = cures.find((c) => c.id === menuCureId);
  const bilanCure = cures.find((c) => c.id === bilanCureId);
  const numericCure = cures.find((c) => c.id === numericModalCureId);
  const rewardCure = rewardModalState
    ? cures.find((c) => c.id === rewardModalState.cureId)
    : null;
  const rewardLog =
    rewardCure && rewardModalState
      ? rewardCure.logs.find((l) => l.date === rewardModalState.date)
      : null;

  return (
    <View style={{ flex: 1, backgroundColor: '#0F1115' }}>
      <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Text style={styles.brand}>BARRE HAUTE</Text>
          <View style={styles.topRightPills}>
            <View style={styles.momentumPill}>
              <Text style={styles.momentumText}>
                🔥 {streak}j • x{multiplier.toFixed(1)}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.reminderPill}
              onPress={() => setReminderModalOpen(true)}
            >
              <Text style={styles.reminderPillText}>
                🔔 {reminder.enabled ? formatTime(reminder.hour, reminder.minute) : 'Off'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Carte Personnage (5 colonnes) */}
        <View style={styles.charCard}>
          <View style={styles.charCardHeader}>
            <Text style={styles.charCardTitle}>CARTE PERSONNAGE</Text>
            <Text style={styles.charCardHint}>Touche un attribut</Text>
          </View>

          <View style={styles.fiveColsRow}>
            {TAGS.map((t) => {
              const xp = tagXpMap[t.id] || 0;
              const lvl = Math.floor(xp / 100) + 1;
              const pct = xp % 100;

              return (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.statCol, { borderColor: t.color }]}
                  onPress={() => {
                    setSelectedTagId(t.id);
                    setScreen('tag');
                  }}
                >
                  <Text style={styles.statColIcon}>{t.icon}</Text>
                  <Text style={[styles.statColName, { color: t.color }]} numberOfLines={1}>
                    {t.label}
                  </Text>
                  <Text style={styles.statColLvl}>Niv.{lvl}</Text>
                  <View style={styles.statMiniTrack}>
                    <View
                      style={[
                        styles.statMiniFill,
                        { width: `${pct}%`, backgroundColor: t.color },
                      ]}
                    />
                  </View>
                  <Text style={styles.statColXp}>{xp} XP</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Liste des cures en cours */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            Cures en cours ({activeCures.length})
          </Text>
          <Text style={styles.noPunishHint}>Expérience acquise • 0 punition</Text>
        </View>

        {activeCures.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Aucune cure active</Text>
            <Text style={styles.emptySub}>
              Lance une cure en Mode Simple (7j / 30j) ou Mode RPG pour faire monter tes 5 attributs.
            </Text>
          </View>
        ) : (
          activeCures.map((c) => renderCureCard(c, false))
        )}

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => setScreen('create')}
        >
          <Text style={styles.primaryBtnText}>+ Nouvelle cure</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* MODALE : SAISIE CHIFFRÉE (MODE RPG) */}
      <Modal visible={!!numericCure} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{numericCure?.title}</Text>
            <Text style={styles.modalSub}>
              Combien de « {numericCure?.unit} » as-tu validés aujourd'hui ?
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              autoFocus
              placeholder={`Ex. 25 (${numericCure?.unit})`}
              placeholderTextColor="#6B7280"
              value={numericInputVal}
              onChangeText={setNumericInputVal}
            />
            <View style={styles.row}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setNumericModalCureId(null)}
              >
                <Text style={styles.secondaryBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.secondaryBtn, { backgroundColor: '#F97316', borderColor: '#F97316' }]}
                onPress={handleConfirmNumeric}
              >
                <Text style={[styles.secondaryBtnText, { color: '#0B0D11', fontWeight: '800' }]}>
                  Valider
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODALE : RÉCOMPENSE DU JOUR & MICRO-JOURNAL */}
      <Modal visible={!!rewardCure && !!rewardLog} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.brand}>
              {rewardModalState?.justCompleted
                ? '🏆 CURE ACCOMPLIE À 100 % !'
                : '✓ JOURNÉE VALIDÉE'}
            </Text>
            <Text style={styles.modalTitle}>
              {rewardCure?.title} — Jour {rewardLog?.dayNumber}/{rewardCure?.targetDays}
            </Text>
            <Text style={styles.xpGainLine}>
              +{rewardLog?.xpEarned || 0} XP gagnés sur{' '}
              {rewardCure ? getTagObj(rewardCure.tagId).label : ''}
            </Text>

            {/* Coffre Bonus du Jour */}
            {!rewardLog?.bonusOpened ? (
              <TouchableOpacity
                style={styles.bonusRollBtn}
                onPress={handleRollDailyBonus}
              >
                <Text style={styles.bonusRollText}>
                  🎁 Ouvrir le bonus du jour (tirage XP)
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.bonusResultBox}>
                <Text style={styles.bonusResultText}>
                  {rolledRewardBanner
                    ? `${rolledRewardBanner.emoji} ${rolledRewardBanner.label} : +${rolledRewardBanner.xp} XP bonus !`
                    : `🎁 Bonus du jour déjà ouvert : +${rewardLog.bonusXp} XP`}
                </Text>
              </View>
            )}

            {/* Micro-Journal */}
            <Text style={styles.label}>Carnet de bord du jour</Text>
            <Text style={styles.promptText}>{rewardLog?.prompt}</Text>
            <TextInput
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              multiline
              placeholder="Écris quelques lignes (envoyé par email à la fin de la cure)..."
              placeholderTextColor="#6B7280"
              value={journalDraft}
              onChangeText={setJournalDraft}
            />

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleSaveJournalAndClose}
            >
              <Text style={styles.primaryBtnText}>
                {rewardModalState?.justCompleted
                  ? 'Voir ma Carte Bilan & Mon Journal'
                  : 'Enregistrer'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODALE : MENU CACHÉ (•••) */}
      <Modal visible={!!menuCure} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{menuCure?.title}</Text>

            <TouchableOpacity
              style={styles.menuItemBtn}
              onPress={() => {
                const id = menuCure.id;
                setMenuCureId(null);
                setBilanCureId(id);
              }}
            >
              <Text style={styles.menuItemText}>📸 Voir la Carte Bilan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItemBtn}
              onPress={() => {
                const target = menuCure;
                setMenuCureId(null);
                handleExportJournalEmail(target);
              }}
            >
              <Text style={styles.menuItemText}>
                ✉️ Envoyer les journaux par email ({menuCure?.logs.length || 0} entrées)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuItemBtn, { borderColor: '#7F1D1D' }]}
              onPress={() => handleAbandonCure(menuCure)}
            >
              <Text style={[styles.menuItemText, { color: '#F87171' }]}>
                Abandonner cette cure
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.ghostCenterBtn}
              onPress={() => setMenuCureId(null)}
            >
              <Text style={styles.secondaryBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODALE : CARTE BILAN + EXPORT EMAIL */}
      <Modal visible={!!bilanCure} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          {bilanCure && (() => {
            const tag = getTagObj(bilanCure.tagId);
            const done = bilanCure.logs.length;
            const pct = Math.round((done / bilanCure.targetDays) * 100);
            const totalUnits = bilanCure.logs.reduce(
              (acc, l) => acc + (l.value || 0),
              0
            );
            const totalXp = bilanCure.logs.reduce(
              (acc, l) => acc + (l.xpEarned || 0) + (l.bonusXp || 0),
              0
            );

            return (
              <View style={[styles.bilanCard, { borderColor: tag.color }]}>
                <Text style={styles.brand}>BARRE HAUTE</Text>
                <Text style={styles.bilanBadge}>
                  {bilanCure.status === 'completed'
                    ? '🏆 CURE ACCOMPLIE'
                    : '⚡ PROGRESSION EN COURS'}
                </Text>

                <Text style={styles.bilanTitle}>{bilanCure.title}</Text>
                <Text style={[styles.bilanStatTag, { color: tag.color }]}>
                  {tag.icon} {tag.label} • +{totalXp} XP
                </Text>

                <View style={styles.bilanNumbersBox}>
                  <Text style={styles.bilanBigNumber}>
                    {done} / {bilanCure.targetDays}
                  </Text>
                  <Text style={styles.bilanBigSub}>
                    JOURS VALIDÉS ({pct} %)
                  </Text>
                  {bilanCure.trackingType === 'numeric' && (
                    <Text style={[styles.bilanUnits, { color: tag.color }]}>
                      {totalUnits} {bilanCure.unit} cumulés
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: tag.color }]}
                  onPress={() => handleExportJournalEmail(bilanCure)}
                >
                  <Text style={[styles.primaryBtnText, { color: '#0B0D11' }]}>
                    ✉️ Recevoir mes journaux par email
                  </Text>
                </TouchableOpacity>

                <View style={styles.completedActionsRow}>
                  <TouchableOpacity
                    style={styles.smallActionBtn}
                    onPress={() => handleShareJournalText(bilanCure)}
                  >
                    <Text style={styles.smallActionText}>📤 Copier / Partager</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.smallActionBtn}
                    onPress={() => setBilanCureId(null)}
                  >
                    <Text style={styles.smallActionText}>Fermer</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })()}
        </View>
      </Modal>

      {/* MODALE : RAPPEL QUOTIDIEN UNIQUE */}
      <Modal visible={reminderModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Rappel quotidien unique</Text>
            <Text style={styles.modalSub}>
              Une seule notification par jour pour l'ensemble de tes cures.
            </Text>

            <View style={styles.timeBox}>
              <View style={styles.timeColumn}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminder((r) => ({ ...r, hour: (r.hour + 1) % 24 }))
                  }
                >
                  <Text style={styles.stepText}>+</Text>
                </TouchableOpacity>
                <Text style={styles.timeValue}>
                  {String(reminder.hour).padStart(2, '0')}h
                </Text>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminder((r) => ({ ...r, hour: (r.hour + 23) % 24 }))
                  }
                >
                  <Text style={styles.stepText}>-</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.timeColon}>:</Text>

              <View style={styles.timeColumn}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminder((r) => ({ ...r, minute: (r.minute + 5) % 60 }))
                  }
                >
                  <Text style={styles.stepText}>+</Text>
                </TouchableOpacity>
                <Text style={styles.timeValue}>
                  {String(reminder.minute).padStart(2, '0')}
                </Text>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminder((r) => ({ ...r, minute: (r.minute + 55) % 60 }))
                  }
                >
                  <Text style={styles.stepText}>-</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={handleTestNotification}
            >
              <Text style={styles.secondaryBtnText}>Tester la notif (3 s)</Text>
            </TouchableOpacity>

            <View style={[styles.row, { marginTop: 12 }]}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={async () => {
                  const updated = { ...reminder, enabled: !reminder.enabled };
                  await persistState(cures, archivedXp, updated);
                  await scheduleGlobalReminder(updated);
                }}
              >
                <Text style={styles.secondaryBtnText}>
                  {reminder.enabled ? 'Désactiver' : 'Activer'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryBtn, { backgroundColor: '#F97316', borderColor: '#F97316' }]}
                onPress={async () => {
                  await persistState(cures, archivedXp, reminder);
                  await scheduleGlobalReminder(reminder);
                  setReminderModalOpen(false);
                }}
              >
                <Text style={[styles.secondaryBtnText, { color: '#0B0D11', fontWeight: '800' }]}>
                  Enregistrer
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0F1115',
    paddingHorizontal: 18,
    paddingTop: 52,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  topRightPills: {
    flexDirection: 'row',
    gap: 8,
  },
  brand: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  momentumPill: {
    backgroundColor: '#261912',
    borderWidth: 1,
    borderColor: '#F97316',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  momentumText: {
    color: '#FDBA74',
    fontSize: 12,
    fontWeight: '700',
  },
  reminderPill: {
    backgroundColor: '#181B22',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  reminderPillText: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '600',
  },
  charCard: {
    backgroundColor: '#161920',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 18,
  },
  charCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  charCardTitle: {
    color: '#E5E7EB',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  charCardHint: {
    color: '#6B7280',
    fontSize: 11,
  },
  fiveColsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  statCol: {
    flex: 1,
    backgroundColor: '#0F1115',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
  },
  statColIcon: {
    fontSize: 16,
    marginBottom: 2,
  },
  statColName: {
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 2,
  },
  statColLvl: {
    color: '#F9FAFB',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  statMiniTrack: {
    width: '85%',
    height: 4,
    backgroundColor: '#262B36',
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 3,
  },
  statMiniFill: {
    height: '100%',
    borderRadius: 99,
  },
  statColXp: {
    color: '#9CA3AF',
    fontSize: 9,
    fontWeight: '600',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '800',
  },
  noPunishHint: {
    color: '#6B7280',
    fontSize: 11,
  },
  cureCard: {
    backgroundColor: '#181B22',
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 14,
  },
  cureCardCompleted: {
    opacity: 0.92,
  },
  cureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cureTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cureTagPill: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
  modePill: {
    color: '#9CA3AF',
    backgroundColor: '#0F1115',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    fontSize: 10,
    fontWeight: '700',
  },
  trophyPill: {
    color: '#FACC15',
    fontSize: 11,
    fontWeight: '800',
  },
  dotsBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  dotsText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cureTitle: {
    color: '#F9FAFB',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 6,
    marginBottom: 8,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  unitTotal: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '600',
  },
  barTrack: {
    width: '100%',
    height: 8,
    backgroundColor: '#0F1115',
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 10,
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  miniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 12,
  },
  miniBlock: {
    width: 11,
    height: 11,
    borderRadius: 3,
    backgroundColor: '#252A36',
    borderWidth: 1,
    borderColor: '#323848',
  },
  moreBlocksText: {
    color: '#9CA3AF',
    fontSize: 10,
    marginLeft: 4,
  },
  validateBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  validateBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  completedActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  smallActionBtn: {
    flex: 1,
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  smallActionText: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#181B22',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 18,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySub: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyHint: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 6,
    marginBottom: 10,
  },
  primaryBtn: {
    backgroundColor: '#F97316',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  backBtn: {
    marginBottom: 12,
  },
  backBtnText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '600',
  },
  heading: {
    color: '#F9FAFB',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 14,
  },
  modeSwitchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  modeCard: {
    flex: 1,
    backgroundColor: '#181B22',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2E3442',
  },
  modeCardActive: {
    borderColor: '#F97316',
    backgroundColor: '#261912',
  },
  modeCardTitle: {
    color: '#F9FAFB',
    fontSize: 14,
    fontWeight: '800',
  },
  modeCardSub: {
    color: '#9CA3AF',
    fontSize: 11,
    marginTop: 2,
  },
  card: {
    backgroundColor: '#181B22',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 16,
  },
  label: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0F1115',
    color: '#F9FAFB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#2E3442',
    marginBottom: 8,
  },
  tagSelectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  tagSelectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  tagSelectIcon: {
    fontSize: 14,
  },
  tagSelectLabel: {
    color: '#D1D5DB',
    fontSize: 13,
    fontWeight: '600',
  },
  tagDescBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
  },
  tagDescText: {
    fontSize: 12,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  choiceBtn: {
    flex: 1,
    backgroundColor: '#0F1115',
    paddingVertical: 11,
    borderRadius: 10,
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
    fontSize: 14,
  },
  choiceTextActive: {
    color: '#F97316',
  },
  quickChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  quickChip: {
    backgroundColor: '#262B36',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  quickChipText: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
  tagHeroCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  tagHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  tagHeroIcon: {
    fontSize: 32,
  },
  tagHeroTitle: {
    fontSize: 22,
    fontWeight: '900',
  },
  tagHeroLevel: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '700',
  },
  tagHeroDesc: {
    color: '#D1D5DB',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#181B22',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2E3442',
  },
  modalTitle: {
    color: '#F9FAFB',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 6,
  },
  modalSub: {
    color: '#9CA3AF',
    fontSize: 13,
    marginBottom: 12,
  },
  xpGainLine: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 12,
  },
  bonusRollBtn: {
    backgroundColor: '#261912',
    borderWidth: 1,
    borderColor: '#F97316',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  bonusRollText: {
    color: '#FDBA74',
    fontSize: 14,
    fontWeight: '800',
  },
  bonusResultBox: {
    backgroundColor: '#0E2920',
    borderWidth: 1,
    borderColor: '#10B981',
    padding: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  bonusResultText: {
    color: '#6EE7B7',
    fontSize: 13,
    fontWeight: '800',
  },
  promptText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  menuItemBtn: {
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginTop: 8,
  },
  menuItemText: {
    color: '#F9FAFB',
    fontSize: 14,
    fontWeight: '700',
  },
  ghostCenterBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '700',
  },
  bilanCard: {
    backgroundColor: '#12151C',
    borderRadius: 20,
    padding: 22,
    borderWidth: 2,
  },
  bilanBadge: {
    color: '#F9FAFB',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 6,
  },
  bilanTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 8,
  },
  bilanStatTag: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 16,
  },
  bilanNumbersBox: {
    backgroundColor: '#0B0D11',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  bilanBigNumber: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
  },
  bilanBigSub: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 2,
  },
  bilanUnits: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 8,
  },
  timeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 8,
    marginBottom: 10,
  },
  timeColumn: {
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    backgroundColor: '#262B36',
    width: 46,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    color: '#F9FAFB',
    fontSize: 18,
    fontWeight: '700',
  },
  timeValue: {
    color: '#F9FAFB',
    fontSize: 22,
    fontWeight: '800',
  },
  timeColon: {
    color: '#6B7280',
    fontSize: 22,
    fontWeight: '800',
  },
});
