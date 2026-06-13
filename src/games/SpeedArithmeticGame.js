import React, { useEffect, useState, useRef } from "react";
import { Pressable, StyleSheet, Text, View, Animated } from "react-native";
import GameLayout from "../components/GameLayout";
import ResultModal from "../components/ResultModal";
import { useGameStage } from "../utils/useGameStage";
import { Sounds } from "../utils/sounds";
import { COLORS, RADII, SPACE, TYPE } from "../theme";
import { incrementGamePlayed, incrementStageCleared } from "../utils/stats";

function generateEquation(stage) {
  let a, b, op, ans;
  const rand = Math.random();
  
  if (stage <= 2) {
    // Addition & subtraction
    op = rand > 0.5 || stage === 1 ? "+" : "-";
    a = Math.floor(Math.random() * (10 + stage * 5)) + 1;
    b = Math.floor(Math.random() * (10 + stage * 5)) + 1;
    if (op === "-" && a < b) [a, b] = [b, a]; // Avoid negative answers early on
    ans = op === "+" ? a + b : a - b;
  } else {
    // Mix multiplication
    if (rand < 0.3) {
      op = "*";
      a = Math.floor(Math.random() * (5 + stage)) + 2;
      b = Math.floor(Math.random() * 9) + 2;
      ans = a * b;
    } else {
      op = rand < 0.6 ? "+" : "-";
      a = Math.floor(Math.random() * (20 + stage * 10)) + 10;
      b = Math.floor(Math.random() * (20 + stage * 10)) + 10;
      if (op === "-" && a < b) [a, b] = [b, a];
      ans = op === "+" ? a + b : a - b;
    }
  }

  // Generate distractors
  const options = [ans];
  while (options.length < 4) {
    const shift = Math.floor(Math.random() * 11) - 5;
    const distractor = ans + (shift === 0 ? 2 : shift);
    if (!options.includes(distractor) && distractor >= 0) {
      options.push(distractor);
    }
  }

  // Shuffle options
  options.sort(() => Math.random() - 0.5);

  return { text: `${a} ${op} ${b}`, ans, options };
}

export default function SpeedArithmeticGame({ game, onBack, onStageComplete, onStageSelect, progress }) {
  const { stage, setStage, markStageComplete } = useGameStage(game, progress, onStageSelect, onStageComplete);
  
  const targetScore = 8 + Math.floor(stage / 2) * 2;
  const timeLimit = Math.max(30 - Math.floor(stage / 3) * 5, 15);
  
  const [eq, setEq] = useState(() => generateEquation(stage));
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isWin, setIsWin] = useState(false);
  
  const timerAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setScore(0);
    setTimeLeft(timeLimit);
    setEq(generateEquation(stage));
    setIsPlaying(false);
    setShowModal(false);
    timerAnim.setValue(1);
  }, [stage, timeLimit, timerAnim]);

  useEffect(() => {
    if (!isPlaying) return;

    Animated.timing(timerAnim, {
      toValue: 0,
      duration: timeLimit * 1000,
      useNativeDriver: false
    }).start();

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          finishGame(score);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      timerAnim.stopAnimation();
    };
  }, [isPlaying, timeLimit, score, timerAnim]);

  const startGame = async () => {
    Sounds.tap();
    await incrementGamePlayed();
    setIsPlaying(true);
  };

  const handleAnswer = (option) => {
    if (!isPlaying) return;

    if (option === eq.ans) {
      Sounds.success();
      const newScore = score + 1;
      setScore(newScore);
      if (newScore >= targetScore) {
        finishGame(newScore);
      } else {
        setEq(generateEquation(stage));
      }
    } else {
      Sounds.error();
      // Penalty: deduct 1 sec
      setTimeLeft(prev => Math.max(0, prev - 1));
      // Adjust timer bar
      const currentVal = timerAnim._value; // access current value roughly
      timerAnim.setValue(Math.max(0, currentVal - (1 / timeLimit)));
    }
  };

  const finishGame = async (finalScore) => {
    setIsPlaying(false);
    timerAnim.stopAnimation();
    if (finalScore >= targetScore) {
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

  const timerWidth = timerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"]
  });

  return (
    <GameLayout
      game={game}
      onBack={onBack}
      onStageChange={setStage}
      progress={progress}
      stage={stage}
      statusText={`Score ${targetScore} points in ${timeLimit}s`}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.scoreText}>Score: <Text style={{color: game.accent}}>{score}</Text> / {targetScore}</Text>
          <Text style={styles.timeText}>{timeLeft}s</Text>
        </View>

        <View style={styles.timerTrack}>
          <Animated.View style={[styles.timerFill, { width: timerWidth, backgroundColor: game.accent }]} />
        </View>

        {!isPlaying && score === 0 && timeLeft === timeLimit ? (
          <View style={styles.startOverlay}>
            <Pressable onPress={startGame} style={[styles.btn, { backgroundColor: game.accent }]}>
              <Text style={styles.btnText}>Start Clock</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.playArea}>
            <Text style={styles.equation}>{eq.text} = ?</Text>
            
            <View style={styles.grid}>
              {eq.options.map((opt, i) => (
                <Pressable
                  key={i}
                  onPress={() => handleAnswer(opt)}
                  style={({pressed}) => [
                    styles.optBtn,
                    pressed && styles.optBtnPressed
                  ]}
                >
                  <Text style={styles.optText}>{opt}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>

      <ResultModal
        visible={showModal}
        isWin={isWin}
        title={isWin ? "Speed Demon!" : "Time's Up"}
        subtitle={`You needed ${targetScore} correct answers.`}
        stats={[
          { label: "Score", value: score },
          { label: "Time Left", value: `${timeLeft}s` }
        ]}
        onNext={isWin ? () => setStage(stage + 1) : undefined}
        onRetry={() => {
          setShowModal(false);
          setScore(0);
          setTimeLeft(timeLimit);
          timerAnim.setValue(1);
          setEq(generateEquation(stage));
        }}
        accentColor={game.accent}
      />
    </GameLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: SPACE.lg
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: SPACE.md
  },
  scoreText: {
    ...TYPE.h2,
    color: COLORS.textPrimary
  },
  timeText: {
    ...TYPE.h2,
    color: COLORS.textSecondary
  },
  timerTrack: {
    height: 8,
    backgroundColor: COLORS.surfaceBright,
    borderRadius: RADII.full,
    overflow: "hidden",
    marginBottom: SPACE.xxl
  },
  timerFill: {
    height: "100%",
    borderRadius: RADII.full
  },
  startOverlay: {
    alignItems: "center",
    marginTop: SPACE.xxxl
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
  playArea: {
    alignItems: "center"
  },
  equation: {
    fontSize: 48,
    fontWeight: "900",
    color: COLORS.textPrimary,
    marginBottom: SPACE.xxxl,
    letterSpacing: 2
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACE.lg,
    justifyContent: "center"
  },
  optBtn: {
    backgroundColor: COLORS.surfaceBright,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: RADII.lg,
    width: "45%",
    aspectRatio: 2,
    justifyContent: "center",
    alignItems: "center"
  },
  optBtnPressed: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.borderBright
  },
  optText: {
    ...TYPE.h2,
    color: COLORS.textPrimary
  }
});
