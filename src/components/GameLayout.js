import React from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { COLORS, RADII, SPACE, TYPE } from "../theme";

export default function GameLayout({
  children,
  game,
  onBack,
  onStageChange,
  progress,
  scrollEnabled = true,
  stage,
  statusText
}) {
  const highestStage = progress?.highestStage || 1;
  const completedStages = new Set(progress?.completedStages || []);

  // Endless stage sliding window (shows 5 stages at a time)
  const windowStart = Math.max(1, Math.min(highestStage - 4, stage - 2));
  const displayStages = Array.from({ length: 5 }, (_, i) => windowStart + i);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <View style={styles.titleBlock}>
          <Text style={[styles.kicker, { color: game.accent }]}>{game.kicker}</Text>
          <Text style={styles.title}>{game.title}</Text>
        </View>
      </View>

      <View style={styles.accentStripe}>
        <View style={[styles.stripeGlow, { backgroundColor: game.accent }]} />
      </View>

      <View style={styles.stagePanel}>
        <View>
          <Text style={styles.stageLabel}>Current Stage</Text>
          <Text style={styles.stageValue}>Stage {stage}</Text>
        </View>
        <View style={styles.stageStats}>
          <Text style={styles.statText}>Unlocked: {highestStage}</Text>
          <Text style={styles.statText}>Cleared: {completedStages.size}</Text>
        </View>
      </View>

      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.stageSelector}
      >
        {displayStages.map((stageNumber) => {
          const isUnlocked = stageNumber <= highestStage;
          const isActive = stageNumber === stage;
          const isComplete = completedStages.has(stageNumber);

          return (
            <Pressable
              disabled={!isUnlocked}
              key={stageNumber}
              onPress={() => onStageChange(stageNumber)}
              style={[
                styles.stageButton,
                isActive && { backgroundColor: game.accent, borderColor: game.accent },
                isComplete && !isActive && styles.completeStage,
                !isUnlocked && styles.lockedStage
              ]}
            >
              <Text
                style={[
                  styles.stageButtonText,
                  isActive && styles.activeStageText,
                  !isUnlocked && styles.lockedStageText
                ]}
              >
                {stageNumber}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {statusText ? (
        <View style={styles.statusBanner}>
          <Text style={styles.statusText}>{statusText}</Text>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.content} scrollEnabled={scrollEnabled}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: COLORS.bg,
    flex: 1
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    gap: SPACE.lg,
    padding: SPACE.lg,
    paddingBottom: SPACE.sm
  },
  backButton: {
    alignItems: "center",
    borderColor: COLORS.borderBright,
    borderRadius: RADII.md,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    paddingHorizontal: SPACE.md
  },
  backText: {
    ...TYPE.bodySm,
    color: COLORS.textPrimary
  },
  titleBlock: {
    flex: 1
  },
  kicker: {
    ...TYPE.caption,
    marginBottom: 2
  },
  title: {
    ...TYPE.h1,
    color: COLORS.textPrimary,
    lineHeight: 31
  },
  accentStripe: {
    height: 2,
    marginHorizontal: SPACE.lg,
    marginBottom: SPACE.lg,
    overflow: "hidden",
    position: "relative",
    width: 60
  },
  stripeGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 2
  },
  stagePanel: {
    alignItems: "center",
    backgroundColor: COLORS.surfaceBright,
    borderColor: COLORS.border,
    borderRadius: RADII.lg,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: SPACE.lg,
    padding: SPACE.lg
  },
  stageLabel: {
    ...TYPE.caption,
    color: COLORS.textSecondary
  },
  stageValue: {
    ...TYPE.h2,
    color: COLORS.textPrimary,
    marginTop: 2
  },
  stageStats: {
    alignItems: "flex-end",
    gap: 4
  },
  statText: {
    ...TYPE.bodySm,
    color: COLORS.textSecondary
  },
  stageSelector: {
    alignItems: "center",
    flexDirection: "row",
    gap: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.lg
  },
  stageButton: {
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderColor: COLORS.borderBright,
    borderRadius: RADII.md,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42
  },
  completeStage: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.success
  },
  lockedStage: {
    backgroundColor: "transparent",
    borderColor: COLORS.border,
    opacity: 0.5
  },
  stageButtonText: {
    ...TYPE.bodySm,
    color: COLORS.textPrimary
  },
  activeStageText: {
    color: "#FFFFFF"
  },
  lockedStageText: {
    color: COLORS.textMuted
  },
  statusBanner: {
    backgroundColor: COLORS.surfaceBright,
    borderRadius: RADII.md,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md
  },
  statusText: {
    ...TYPE.bodySm,
    color: COLORS.textSecondary,
    textAlign: "center"
  },
  content: {
    padding: SPACE.lg,
    paddingBottom: SPACE.xxxl
  }
});
