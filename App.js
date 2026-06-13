import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from "react-native";

import CognitiveTrainingGame from "./src/games/CognitiveTrainingGame";
import NBackGame from "./src/games/NBackGame";
import SpeedArithmeticGame from "./src/games/SpeedArithmeticGame";
import PatternMatrixGame from "./src/games/PatternMatrixGame";
import WaterSortGame from "./src/games/WaterSortGame";

import {
  getDefaultProgress,
  loadProgress,
  resetAllProgress,
  selectStage,
  completeStage
} from "./src/utils/progress";
import { loadStats, resetStats } from "./src/utils/stats";
import { COLORS, GAME_ACCENTS, RADII, SPACE, TYPE } from "./src/theme";

const GAME_CATALOG = [
  {
    id: "water-sort",
    title: "Water Sort",
    kicker: "Liquid sorting",
    summary: "Plan ahead and separate mixed colours into their own tubes.",
    accent: GAME_ACCENTS["water-sort"],
    component: WaterSortGame
  },
  {
    id: "n-back",
    title: "N-Back Challenge",
    kicker: "Working memory",
    summary: "The gold standard of cognitive training. Track moving sequences.",
    accent: GAME_ACCENTS["n-back"],
    component: NBackGame
  },
  {
    id: "speed-math",
    title: "Speed Arithmetic",
    kicker: "Processing speed",
    summary: "Rapid-fire mental math under a tight countdown timer.",
    accent: GAME_ACCENTS["speed-math"],
    component: SpeedArithmeticGame
  },
  {
    id: "pattern-matrix",
    title: "Pattern Matrix",
    kicker: "Visual-spatial",
    summary: "Memorize and reproduce complex grid patterns from memory.",
    accent: GAME_ACCENTS["pattern-matrix"],
    component: PatternMatrixGame
  },
  {
    id: "cognitive",
    title: "Mind Circuit",
    kicker: "Multi-domain",
    summary: "Train memory, focus, and logic with quick alternating mini-games.",
    accent: GAME_ACCENTS["cognitive"],
    component: CognitiveTrainingGame
  }
];

export default function App() {
  const [progress, setProgress] = useState(getDefaultProgress(GAME_CATALOG));
  const [stats, setStats] = useState({ gamesPlayed: 0, stagesCleared: 0, bestStreaks: {} });
  const [activeGameId, setActiveGameId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    
    Promise.all([loadProgress(GAME_CATALOG), loadStats()])
      .then(([storedProgress, storedStats]) => {
        if (mounted) {
          setProgress(storedProgress);
          setStats(storedStats);
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Reload stats whenever returning to dashboard
  useEffect(() => {
    if (!activeGameId && !isLoading) {
      loadStats().then(setStats);
    }
  }, [activeGameId, isLoading]);

  const activeGame = useMemo(
    () => GAME_CATALOG.find((game) => game.id === activeGameId),
    [activeGameId]
  );

  const handleStageSelect = async (gameId, stage) => {
    const nextProgress = await selectStage(progress, GAME_CATALOG, gameId, stage);
    setProgress(nextProgress);
  };

  const handleStageComplete = async (gameId, stage) => {
    const nextProgress = await completeStage(progress, GAME_CATALOG, gameId, stage);
    setProgress(nextProgress);
  };

  const handleResetProgress = () => {
    Alert.alert(
      "Reset Progress?",
      "Are you sure you want to delete all your saved progress and stats? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Reset", 
          style: "destructive",
          onPress: async () => {
            const nextProgress = await resetAllProgress(GAME_CATALOG);
            const emptyStats = await resetStats();
            setProgress(nextProgress);
            setStats(emptyStats);
          }
        }
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
        <ActivityIndicator color={COLORS.accent} size="large" />
      </SafeAreaView>
    );
  }

  if (activeGame) {
    const GameComponent = activeGame.component;
    return (
      <GameComponent
        game={activeGame}
        progress={progress[activeGame.id]}
        onBack={() => setActiveGameId(null)}
        onStageComplete={handleStageComplete}
        onStageSelect={handleStageSelect}
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <ScrollView contentContainerStyle={styles.content}>
        
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Brain Games</Text>
            <Text style={styles.title}>Train your mind</Text>
          </View>
          <View style={styles.statsBadge}>
            <Text style={styles.statsValue}>{stats.stagesCleared}</Text>
            <Text style={styles.statsLabel}>Total Cleared</Text>
          </View>
        </View>

        <Text style={styles.subtitle}>
          Five infinite, procedurally generated exercises designed to improve cognitive function.
        </Text>

        <View style={styles.cards}>
          {GAME_CATALOG.map((game) => {
            const gameProgress = progress[game.id] || {};
            const clearedCount = gameProgress.completedStages?.length || 0;
            const highestUnlocked = gameProgress.highestStage || 1;

            return (
              <Pressable
                key={game.id}
                onPress={() => setActiveGameId(game.id)}
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.pressed
                ]}
              >
                <View style={[styles.cardGlow, { backgroundColor: game.accent }]} />
                <View style={styles.cardContent}>
                  <View style={styles.cardTop}>
                    <View>
                      <Text style={[styles.kicker, { color: game.accent }]}>{game.kicker}</Text>
                      <Text style={styles.cardTitle}>{game.title}</Text>
                    </View>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelBadgeText}>Lv. {highestUnlocked}</Text>
                    </View>
                  </View>
                  <Text style={styles.cardSummary}>{game.summary}</Text>
                  
                  <View style={styles.cardFooter}>
                    <Text style={styles.metaText}>{clearedCount} stages cleared</Text>
                    <Text style={styles.metaText}>Best Streak: {stats.bestStreaks?.[game.id] || 0}</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.globalStats}>
          <Text style={styles.globalStatsTitle}>Lifetime Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statBoxVal}>{stats.gamesPlayed}</Text>
              <Text style={styles.statBoxLabel}>Games Played</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statBoxVal}>{stats.stagesCleared}</Text>
              <Text style={styles.statBoxLabel}>Stages Cleared</Text>
            </View>
          </View>
        </View>

        <Pressable onPress={handleResetProgress} style={styles.resetButton}>
          <Text style={styles.resetText}>Reset All Progress</Text>
        </Pressable>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg
  },
  loadingScreen: {
    alignItems: "center",
    backgroundColor: COLORS.bg,
    flex: 1,
    justifyContent: "center"
  },
  content: {
    padding: SPACE.xl,
    paddingBottom: 40
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACE.md
  },
  eyebrow: {
    ...TYPE.caption,
    color: COLORS.accentLight
  },
  title: {
    ...TYPE.mega,
    color: COLORS.textPrimary,
    marginTop: 2
  },
  statsBadge: {
    alignItems: "center",
    backgroundColor: COLORS.surfaceBright,
    borderRadius: RADII.lg,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  statsValue: {
    ...TYPE.h2,
    color: COLORS.textPrimary
  },
  statsLabel: {
    ...TYPE.caption,
    color: COLORS.textMuted,
    marginTop: 2
  },
  subtitle: {
    ...TYPE.body,
    color: COLORS.textSecondary,
    marginBottom: SPACE.xxl,
    lineHeight: 22
  },
  cards: {
    gap: SPACE.lg
  },
  card: {
    borderRadius: RADII.lg,
    position: "relative",
    overflow: "hidden"
  },
  pressed: {
    transform: [{ scale: 0.98 }]
  },
  cardGlow: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    opacity: 0.8
  },
  cardContent: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: RADII.lg,
    padding: SPACE.xl
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start"
  },
  kicker: {
    ...TYPE.caption
  },
  cardTitle: {
    ...TYPE.h2,
    color: COLORS.textPrimary,
    marginTop: 4
  },
  levelBadge: {
    backgroundColor: COLORS.surfaceBright,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs,
    borderRadius: RADII.full
  },
  levelBadgeText: {
    ...TYPE.bodySm,
    color: COLORS.textPrimary
  },
  cardSummary: {
    ...TYPE.body,
    color: COLORS.textSecondary,
    marginTop: SPACE.md,
    lineHeight: 21
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: SPACE.xl,
    paddingTop: SPACE.md,
    borderTopWidth: 1,
    borderColor: COLORS.border
  },
  metaText: {
    ...TYPE.caption,
    color: COLORS.textMuted
  },
  globalStats: {
    marginTop: SPACE.xxxl,
    backgroundColor: COLORS.surface,
    padding: SPACE.xl,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  globalStatsTitle: {
    ...TYPE.h3,
    color: COLORS.textPrimary,
    marginBottom: SPACE.lg
  },
  statsGrid: {
    flexDirection: "row",
    gap: SPACE.md
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceBright,
    padding: SPACE.lg,
    borderRadius: RADII.md,
    alignItems: "center"
  },
  statBoxVal: {
    ...TYPE.h2,
    color: COLORS.accentLight
  },
  statBoxLabel: {
    ...TYPE.caption,
    color: COLORS.textMuted,
    marginTop: SPACE.xs
  },
  resetButton: {
    marginTop: SPACE.xxxl,
    padding: SPACE.lg,
    alignItems: "center"
  },
  resetText: {
    ...TYPE.bodySm,
    color: COLORS.danger
  }
});
