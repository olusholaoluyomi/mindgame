import React, { useCallback, useEffect, useState, useRef } from "react";
import { Pressable, StyleSheet, Text, View, Animated } from "react-native";
import GameLayout from "../components/GameLayout";
import ResultModal from "../components/ResultModal";
import { useGameStage } from "../utils/useGameStage";
import { Sounds } from "../utils/sounds";
import { COLORS, RADII, SPACE, TYPE } from "../theme";
import { incrementGamePlayed, incrementStageCleared } from "../utils/stats";

// Procedural level generator
function generateLevel(stage) {
  const nBack = Math.min(Math.floor((stage + 1) / 2), 4); // Max 4-back
  const rounds = 10 + stage * 2;
  const tempo = Math.max(1500 - stage * 50, 800); // ms per flash
  
  const sequence = [];
  let matches = 0;
  
  for (let i = 0; i < rounds; i++) {
    // 30% chance to force a match if possible
    if (i >= nBack && Math.random() < 0.3) {
      sequence.push(sequence[i - nBack]);
      matches++;
    } else {
      let cell = Math.floor(Math.random() * 9);
      if (i >= nBack && cell === sequence[i - nBack]) {
        cell = (cell + 1) % 9; // Avoid accidental matches
      }
      sequence.push(cell);
    }
  }

  return { nBack, rounds, tempo, sequence, matches };
}

export default function NBackGame({ game, onBack, onStageComplete, onStageSelect, progress }) {
  const { stage, setStage, markStageComplete } = useGameStage(game, progress, onStageSelect, onStageComplete);
  const [level, setLevel] = useState(() => generateLevel(stage));
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [answers, setAnswers] = useState([]); // { index, isCorrect }
  const [showModal, setShowModal] = useState(false);
  const [isWin, setIsWin] = useState(false);
  const flashAnim = useRef(new Animated.Value(0)).current;

  // Restart when stage changes
  useEffect(() => {
    setLevel(generateLevel(stage));
    setCurrentIndex(-1);
    setIsPlaying(false);
    setAnswers([]);
    setShowModal(false);
  }, [stage]);

  // Flash sequence runner
  useEffect(() => {
    if (!isPlaying || currentIndex >= level.rounds) return;

    flashAnim.setValue(1);
    Animated.timing(flashAnim, {
      toValue: 0,
      duration: level.tempo * 0.8,
      useNativeDriver: true
    }).start();

    const timer = setTimeout(() => {
      // If user didn't answer and it was a match, they missed it
      if (currentIndex >= level.nBack) {
        const isMatch = level.sequence[currentIndex] === level.sequence[currentIndex - level.nBack];
        if (isMatch && !answers.find(a => a.index === currentIndex)) {
          setAnswers(prev => [...prev, { index: currentIndex, isCorrect: false }]);
        }
      }
      
      if (currentIndex + 1 >= level.rounds) {
        finishGame();
      } else {
        setCurrentIndex(prev => prev + 1);
      }
    }, level.tempo);

    return () => clearTimeout(timer);
  }, [currentIndex, isPlaying]);

  const startGame = async () => {
    Sounds.tap();
    await incrementGamePlayed();
    setIsPlaying(true);
    setCurrentIndex(0);
  };

  const handleAnswer = (userSaidMatch) => {
    if (!isPlaying || currentIndex < level.nBack) return;
    if (answers.find(a => a.index === currentIndex)) return; // Already answered

    const isMatch = level.sequence[currentIndex] === level.sequence[currentIndex - level.nBack];
    const isCorrect = userSaidMatch === isMatch;

    if (isCorrect) Sounds.success();
    else Sounds.error();

    setAnswers(prev => [...prev, { index: currentIndex, isCorrect }]);
  };

  const finishGame = async () => {
    setIsPlaying(false);
    const correctCount = answers.filter(a => a.isCorrect).length;
    // Consider rounds before nBack as automatically "correct" because there is no match possible
    const totalPossible = level.rounds - level.nBack;
    const accuracy = totalPossible > 0 ? correctCount / totalPossible : 1;

    if (accuracy >= 0.8) {
      setIsWin(true);
      Sounds.stageClear();
      await markStageComplete();
      await incrementStageCleared(game.id);
    } else {
      setIsWin(false);
      Sounds.error();
    }
    setShowModal(true);
  };

  const renderGrid = () => (
    <View style={styles.grid}>
      {Array.from({ length: 9 }).map((_, i) => {
        const isActive = isPlaying && level.sequence[currentIndex] === i;
        return (
          <View key={i} style={styles.cellContainer}>
            <View style={styles.cell} />
            {isActive && (
              <Animated.View 
                style={[styles.cellActive, { opacity: flashAnim, backgroundColor: game.accent }]} 
              />
            )}
          </View>
        );
      })}
    </View>
  );

  return (
    <GameLayout
      game={game}
      onBack={onBack}
      onStageChange={setStage}
      progress={progress}
      stage={stage}
      statusText={isPlaying ? `Match ${level.nBack}-Back` : `Get ready for ${level.nBack}-Back`}
    >
      <View style={styles.container}>
        {renderGrid()}
        
        <View style={styles.controls}>
          {!isPlaying && currentIndex === -1 ? (
            <Pressable onPress={startGame} style={[styles.btn, { backgroundColor: game.accent }]}>
              <Text style={styles.btnText}>Start Sequence</Text>
            </Pressable>
          ) : (
            <>
              <Pressable 
                disabled={currentIndex < level.nBack}
                onPress={() => handleAnswer(false)} 
                style={[styles.btn, styles.noMatchBtn, currentIndex < level.nBack && styles.disabledBtn]}
              >
                <Text style={styles.btnText}>No Match</Text>
              </Pressable>
              <Pressable 
                disabled={currentIndex < level.nBack}
                onPress={() => handleAnswer(true)} 
                style={[styles.btn, styles.matchBtn, currentIndex < level.nBack && styles.disabledBtn]}
              >
                <Text style={styles.btnText}>Match</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>

      <ResultModal
        visible={showModal}
        isWin={isWin}
        title={isWin ? "Memory Mastered!" : "Not Quite"}
        subtitle={`You needed 80% accuracy to pass.`}
        stats={[
          { label: "Accuracy", value: `${Math.round((answers.filter(a => a.isCorrect).length / Math.max(1, level.rounds - level.nBack)) * 100)}%` },
          { label: "N-Back", value: level.nBack }
        ]}
        onNext={isWin ? () => setStage(stage + 1) : undefined}
        onRetry={() => {
          setShowModal(false);
          setLevel(generateLevel(stage));
          setCurrentIndex(-1);
          setAnswers([]);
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
    width: 240,
    height: 240,
    justifyContent: "space-between",
    alignContent: "space-between"
  },
  cellContainer: {
    width: 72,
    height: 72,
    position: "relative"
  },
  cell: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.surfaceBright,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  cellActive: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: RADII.md
  },
  controls: {
    flexDirection: "row",
    gap: SPACE.md,
    marginTop: SPACE.xxxl
  },
  btn: {
    paddingVertical: SPACE.lg,
    paddingHorizontal: SPACE.xl,
    borderRadius: RADII.lg,
    alignItems: "center",
    minWidth: 120
  },
  matchBtn: {
    backgroundColor: COLORS.success
  },
  noMatchBtn: {
    backgroundColor: COLORS.danger
  },
  disabledBtn: {
    opacity: 0.5
  },
  btnText: {
    ...TYPE.h3,
    color: "#FFF"
  }
});
