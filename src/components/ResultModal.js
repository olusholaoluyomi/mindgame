import React, { useEffect, useRef } from "react";
import { Animated, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, RADII, SPACE, TYPE, buttonStyle, outlineButtonStyle } from "../theme";

export default function ResultModal({
  visible,
  isWin,
  title,
  subtitle,
  stats = [],
  onNext,
  onRetry,
  accentColor = COLORS.accent
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true
        })
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.9);
    }
  }, [visible, fadeAnim, scaleAnim]);

  if (!visible) return null;

  const bgGradientLike = isWin ? `${accentColor}1A` : `${COLORS.danger}1A`;
  const primaryActionColor = isWin ? accentColor : COLORS.surfaceBright;

  return (
    <Modal transparent visible={visible} animationType="none">
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <Animated.View
          style={[
            styles.modalCard,
            { backgroundColor: COLORS.surface },
            { transform: [{ scale: scaleAnim }] }
          ]}
        >
          <View style={[styles.decoration, { backgroundColor: bgGradientLike }]} />
          
          <Text style={[styles.title, { color: isWin ? accentColor : COLORS.danger }]}>
            {title}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          {stats.length > 0 && (
            <View style={styles.statsRow}>
              {stats.map((stat, idx) => (
                <View key={idx} style={styles.statBox}>
                  <Text style={styles.statValue}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.actions}>
            {onRetry && (
              <Pressable onPress={onRetry} style={outlineButtonStyle()}>
                <Text style={styles.outlineButtonText}>Try Again</Text>
              </Pressable>
            )}
            {onNext && (
              <Pressable onPress={onNext} style={buttonStyle(primaryActionColor)}>
                <Text style={styles.primaryButtonText}>
                  {isWin ? "Next Stage" : "Continue"}
                </Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    backgroundColor: COLORS.surfaceOverlay,
    justifyContent: "center",
    padding: SPACE.xl
  },
  modalCard: {
    alignItems: "center",
    borderColor: COLORS.border,
    borderRadius: RADII.xl,
    borderWidth: 1,
    overflow: "hidden",
    padding: SPACE.xxl,
    width: "100%",
    maxWidth: 400
  },
  decoration: {
    height: 120,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0
  },
  title: {
    ...TYPE.h1,
    marginTop: SPACE.xl,
    textAlign: "center"
  },
  subtitle: {
    ...TYPE.body,
    color: COLORS.textSecondary,
    marginBottom: SPACE.xl,
    marginTop: SPACE.sm,
    textAlign: "center"
  },
  statsRow: {
    flexDirection: "row",
    gap: SPACE.md,
    justifyContent: "center",
    marginBottom: SPACE.xl,
    width: "100%"
  },
  statBox: {
    alignItems: "center",
    backgroundColor: COLORS.surfaceBright,
    borderRadius: RADII.lg,
    flex: 1,
    paddingVertical: SPACE.md
  },
  statValue: {
    ...TYPE.h2,
    color: COLORS.textPrimary
  },
  statLabel: {
    ...TYPE.caption,
    color: COLORS.textMuted,
    marginTop: SPACE.xs
  },
  actions: {
    flexDirection: "row",
    gap: SPACE.md,
    justifyContent: "center",
    width: "100%"
  },
  outlineButtonText: {
    ...TYPE.bodySm,
    color: COLORS.textPrimary
  },
  primaryButtonText: {
    ...TYPE.bodySm,
    color: COLORS.bg
  }
});
