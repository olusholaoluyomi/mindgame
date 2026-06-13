import React, { useEffect, useState, useRef } from "react";
import { Pressable, StyleSheet, Text, View, Animated } from "react-native";
import GameLayout from "../components/GameLayout";
import ResultModal from "../components/ResultModal";
import { useGameStage } from "../utils/useGameStage";
import { Sounds } from "../utils/sounds";
import { COLORS, RADII, SPACE, TYPE } from "../theme";
import { incrementGamePlayed, incrementStageCleared } from "../utils/stats";

const COLOR_MAP = {
  blue: "#4B63D2",
  green: "#10B981",
  orange: "#F97316",
  purple: "#A855F7",
  rose: "#EC4899",
  yellow: "#EAB308"
};

const COLOR_NAMES = Object.keys(COLOR_MAP);
const MEMORY_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function generateLevel(stage) {
  const seqLength = Math.min(3 + Math.floor(stage / 2), 8);
  const sequence = [];
  for(let i = 0; i < seqLength; i++) {
    sequence.push(MEMORY_OPTIONS[Math.floor(Math.random() * MEMORY_OPTIONS.length)]);
  }

  // Stroop Test
  const targetColor = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
  const focusOptions = [];
  const usedLabels = new Set();
  
  // Guarantee the correct answer is there
  const correctLabel = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
  focusOptions.push({ label: correctLabel.toUpperCase(), color: targetColor });
  usedLabels.add(correctLabel);

  while(focusOptions.length < 4) {
    const label = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
    const color = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
    if (!usedLabels.has(label) && color !== targetColor) {
      focusOptions.push({ label: label.toUpperCase(), color });
      usedLabels.add(label);
    }
  }
  focusOptions.sort(() => Math.random() - 0.5);

  // Ordering
  const orderCount = Math.min(4 + Math.floor(stage / 2), 8);
  const orderList = [];
  while(orderList.length < orderCount) {
    const num = Math.floor(Math.random() * 99) + 1;
    if (!orderList.includes(num)) orderList.push(num);
  }

  return { sequence, targetColor, focusOptions, orderList };
}

export default function CognitiveTrainingGame({ game, onBack, onStageComplete, onStageSelect, progress }) {
  const { stage, setStage, markStageComplete } = useGameStage(game, progress, onStageSelect, onStageComplete);
  const [level, setLevel] = useState(() => generateLevel(stage));
  const [phase, setPhase] = useState("start"); // start, memory-flash, memory-input, focus, order
  const [flashIndex, setFlashIndex] = useState(-1);
  const [memoryInput, setMemoryInput] = useState([]);
  const [orderInput, setOrderInput] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isWin, setIsWin] = useState(false);

  useEffect(() => {
    setLevel(generateLevel(stage));
    setPhase("start");
    setFlashIndex(-1);
    setMemoryInput([]);
    setOrderInput([]);
    setShowModal(false);
  }, [stage]);

  // Flash sequence runner
  useEffect(() => {
    if (phase !== "memory-flash") return;

    if (flashIndex >= level.sequence.length) {
      setPhase("memory-input");
      return;
    }

    const timer = setTimeout(() => {
      setFlashIndex(prev => prev + 1);
    }, 600); // 600ms per number

    return () => clearTimeout(timer);
  }, [phase, flashIndex, level.sequence.length]);

  const startGame = async () => {
    Sounds.tap();
    await incrementGamePlayed();
    setPhase("memory-flash");
    setFlashIndex(0);
  };

  const handleMemoryTap = (number) => {
    const expected = level.sequence[memoryInput.length];
    if (number !== expected) {
      Sounds.error();
      setMemoryInput([]);
      setPhase("memory-flash");
      setFlashIndex(0);
      return;
    }

    Sounds.tap();
    const nextInput = [...memoryInput, number];
    setMemoryInput(nextInput);

    if (nextInput.length === level.sequence.length) {
      Sounds.success();
      setTimeout(() => setPhase("focus"), 400);
    }
  };

  const handleFocusTap = (option) => {
    if (option.color !== level.targetColor) {
      Sounds.error();
      return; // Force try again
    }
    Sounds.success();
    setTimeout(() => setPhase("order"), 400);
  };

  const handleOrderTap = async (number) => {
    const sortedOrder = [...level.orderList].sort((a, b) => a - b);
    const expected = sortedOrder[orderInput.length];

    if (number !== expected) {
      Sounds.error();
      setOrderInput([]);
      return;
    }

    Sounds.tap();
    const nextOrderInput = [...orderInput, number];
    setOrderInput(nextOrderInput);

    if (nextOrderInput.length === sortedOrder.length) {
      Sounds.stageClear();
      setIsWin(true);
      await markStageComplete();
      await incrementStageCleared(game.id);
      setShowModal(true);
    }
  };

  const getStatusText = () => {
    if (phase === "start") return "Train memory, focus, and logic.";
    if (phase === "memory-flash") return "Memorize the sequence...";
    if (phase === "memory-input") return "Repeat the sequence.";
    if (phase === "focus") return `Tap the tile whose ACTUAL COLOR is ${level.targetColor.toUpperCase()}.`;
    if (phase === "order") return "Tap numbers from smallest to largest.";
    return "Complete!";
  };

  const renderContent = () => {
    if (phase === "start") {
      return (
        <View style={styles.centerBox}>
          <Pressable onPress={startGame} style={[styles.btn, { backgroundColor: game.accent }]}>
            <Text style={styles.btnText}>Start Circuit</Text>
          </Pressable>
        </View>
      );
    }

    if (phase === "memory-flash") {
      const activeNum = level.sequence[flashIndex];
      return (
        <View style={styles.centerBox}>
          {activeNum !== undefined && (
            <Text style={[styles.flashNum, { color: game.accent }]}>{activeNum}</Text>
          )}
        </View>
      );
    }

    if (phase === "memory-input") {
      return (
        <View style={styles.panel}>
          <View style={styles.trackerRow}>
            {level.sequence.map((_, i) => (
              <View key={i} style={[styles.trackerDot, i < memoryInput.length && { backgroundColor: game.accent }]} />
            ))}
          </View>
          <View style={styles.grid}>
            {MEMORY_OPTIONS.map(num => (
              <Pressable key={num} onPress={() => handleMemoryTap(num)} style={styles.numBtn}>
                <Text style={styles.numText}>{num}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      );
    }

    if (phase === "focus") {
      return (
        <View style={styles.panel}>
          <View style={styles.grid}>
            {level.focusOptions.map((opt, i) => (
              <Pressable 
                key={i} 
                onPress={() => handleFocusTap(opt)} 
                style={[styles.colorTile, { backgroundColor: COLOR_MAP[opt.color] }]}
              >
                <Text style={styles.colorTileText}>{opt.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      );
    }

    if (phase === "order") {
      return (
        <View style={styles.panel}>
          <View style={styles.trackerRow}>
            {[...level.orderList].sort((a,b)=>a-b).map(num => (
              <View key={num} style={[styles.orderTracker, orderInput.includes(num) && { backgroundColor: game.accent }]}>
                <Text style={[styles.orderTrackerText, orderInput.includes(num) && { color: "#FFF" }]}>{num}</Text>
              </View>
            ))}
          </View>
          <View style={styles.grid}>
            {level.orderList.map(num => (
              <Pressable 
                key={num} 
                disabled={orderInput.includes(num)}
                onPress={() => handleOrderTap(num)} 
                style={[styles.numBtn, orderInput.includes(num) && styles.numBtnDisabled]}
              >
                <Text style={styles.numText}>{num}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      );
    }
  };

  return (
    <GameLayout
      game={game}
      onBack={onBack}
      onStageChange={setStage}
      progress={progress}
      stage={stage}
      statusText={getStatusText()}
    >
      <View style={styles.container}>
        {renderContent()}
      </View>

      <ResultModal
        visible={showModal}
        isWin={true}
        title="Circuit Complete!"
        subtitle="Great cognitive workout."
        stats={[]}
        onNext={() => setStage(stage + 1)}
        accentColor={game.accent}
      />
    </GameLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: SPACE.xl,
    alignItems: "center"
  },
  centerBox: {
    minHeight: 200,
    justifyContent: "center",
    alignItems: "center"
  },
  btn: {
    paddingVertical: SPACE.lg,
    paddingHorizontal: SPACE.xxl,
    borderRadius: RADII.lg
  },
  btnText: {
    ...TYPE.h3,
    color: "#FFF"
  },
  flashNum: {
    fontSize: 80,
    fontWeight: "900"
  },
  panel: {
    width: "100%",
    maxWidth: 400,
    alignItems: "center"
  },
  trackerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACE.sm,
    justifyContent: "center",
    marginBottom: SPACE.xxl
  },
  trackerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceBright,
    borderColor: COLORS.border,
    borderWidth: 1
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACE.md,
    justifyContent: "center"
  },
  numBtn: {
    width: 64,
    height: 64,
    backgroundColor: COLORS.surfaceBright,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    justifyContent: "center",
    alignItems: "center"
  },
  numBtnDisabled: {
    opacity: 0.3
  },
  numText: {
    ...TYPE.h2,
    color: COLORS.textPrimary
  },
  colorTile: {
    width: "45%",
    aspectRatio: 2.5,
    borderRadius: RADII.md,
    justifyContent: "center",
    alignItems: "center"
  },
  colorTileText: {
    ...TYPE.h3,
    color: "#FFF",
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2
  },
  orderTracker: {
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs,
    backgroundColor: COLORS.surfaceBright,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  orderTrackerText: {
    ...TYPE.bodySm,
    color: COLORS.textMuted
  }
});
