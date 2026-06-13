import React, { useEffect, useState, useRef } from "react";
import { Pressable, StyleSheet, Text, View, Animated } from "react-native";
import GameLayout from "../components/GameLayout";
import ResultModal from "../components/ResultModal";
import { useGameStage } from "../utils/useGameStage";
import { Sounds } from "../utils/sounds";
import { COLORS, RADII, SPACE, TYPE } from "../theme";
import { incrementGamePlayed, incrementStageCleared } from "../utils/stats";

function generateLevel(stage) {
  const size = stage <= 2 ? 3 : stage <= 4 ? 4 : 5; // 3x3, 4x4, 5x5
  const count = Math.min(2 + stage + (stage > 2 ? 1 : 0), size * size - 2);
  const flashTime = Math.max(2000 - stage * 200, 800);
  
  const pattern = new Set();
  while (pattern.size < count) {
    pattern.add(Math.floor(Math.random() * (size * size)));
  }

  return { size, count, flashTime, pattern };
}

export default function PatternMatrixGame({ game, onBack, onStageComplete, onStageSelect, progress }) {
  const { stage, setStage, markStageComplete } = useGameStage(game, progress, onStageSelect, onStageComplete);
  
  const [level, setLevel] = useState(() => generateLevel(stage));
  const [phase, setPhase] = useState("idle"); // idle, flash, recall, complete
  const [selected, setSelected] = useState(new Set());
  const [mistakes, setMistakes] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [isWin, setIsWin] = useState(false);

  useEffect(() => {
    setLevel(generateLevel(stage));
    setPhase("idle");
    setSelected(new Set());
    setMistakes(0);
    setShowModal(false);
  }, [stage]);

  const startGame = async () => {
    Sounds.tap();
    await incrementGamePlayed();
    setPhase("flash");
    
    setTimeout(() => {
      setPhase("recall");
    }, level.flashTime);
  };

  const handleTap = (index) => {
    if (phase !== "recall") return;
    if (selected.has(index)) return;

    const newSelected = new Set(selected);
    newSelected.add(index);
    setSelected(newSelected);

    if (level.pattern.has(index)) {
      Sounds.tap();
      // Check win
      let correctCount = 0;
      newSelected.forEach(i => {
        if (level.pattern.has(i)) correctCount++;
      });
      
      if (correctCount === level.count) {
        finishGame(true);
      }
    } else {
      Sounds.error();
      const newMistakes = mistakes + 1;
      setMistakes(newMistakes);
      
      if (newMistakes >= 2) {
        finishGame(false);
      }
    }
  };

  const finishGame = async (win) => {
    setPhase("complete");
    setIsWin(win);
    
    if (win) {
      Sounds.stageClear();
      await markStageComplete();
      await incrementStageCleared(game.id);
    } else {
      // Just wait a moment to show the correct pattern before modal
    }
    
    setTimeout(() => setShowModal(true), 600);
  };

  const renderGrid = () => {
    const cellSize = 240 / level.size;

    return (
      <View style={[styles.grid, { width: 240 + (level.size - 1) * 8 }]}>
        {Array.from({ length: level.size * level.size }).map((_, i) => {
          const inPattern = level.pattern.has(i);
          const isSelected = selected.has(i);
          
          let cellBg = COLORS.surfaceBright;
          if (phase === "flash" && inPattern) {
            cellBg = game.accent;
          } else if (phase === "recall" || phase === "complete") {
            if (isSelected && inPattern) cellBg = game.accent;
            if (isSelected && !inPattern) cellBg = COLORS.danger;
            if (phase === "complete" && inPattern && !isSelected) cellBg = COLORS.successSoft; // Show missed ones
          }

          return (
            <Pressable
              key={i}
              onPress={() => handleTap(i)}
              style={[
                styles.cell,
                { width: cellSize, height: cellSize, backgroundColor: cellBg },
                (phase === "idle" || phase === "flash") && styles.cellDisabled
              ]}
            />
          );
        })}
      </View>
    );
  };

  return (
    <GameLayout
      game={game}
      onBack={onBack}
      onStageChange={setStage}
      progress={progress}
      stage={stage}
      statusText={
        phase === "idle" ? "Memorize the highlighted pattern" 
        : phase === "flash" ? "Memorize..." 
        : `Recall pattern (${2 - mistakes} tries left)`
      }
    >
      <View style={styles.container}>
        {renderGrid()}

        {phase === "idle" && (
          <Pressable onPress={startGame} style={[styles.btn, { backgroundColor: game.accent, marginTop: SPACE.xxxl }]}>
            <Text style={styles.btnText}>Ready</Text>
          </Pressable>
        )}
      </View>

      <ResultModal
        visible={showModal}
        isWin={isWin}
        title={isWin ? "Perfect Memory!" : "Pattern Broken"}
        subtitle={isWin ? "You recalled the complete pattern." : "You made too many mistakes."}
        stats={[
          { label: "Grid", value: `${level.size}x${level.size}` },
          { label: "Mistakes", value: mistakes }
        ]}
        onNext={isWin ? () => setStage(stage + 1) : undefined}
        onRetry={() => {
          setShowModal(false);
          setLevel(generateLevel(stage));
          setPhase("idle");
          setSelected(new Set());
          setMistakes(0);
        }}
        accentColor={game.accent}
      />
    </GameLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: SPACE.xl
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center"
  },
  cell: {
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.borderBright
  },
  cellDisabled: {
    opacity: 0.9
  },
  btn: {
    paddingVertical: SPACE.lg,
    paddingHorizontal: SPACE.xxl,
    borderRadius: RADII.lg
  },
  btnText: {
    ...TYPE.h3,
    color: "#FFF"
  }
});
