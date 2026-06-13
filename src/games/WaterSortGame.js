import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import GameLayout from "../components/GameLayout";
import ResultModal from "../components/ResultModal";
import { useGameStage } from "../utils/useGameStage";
import { Sounds } from "../utils/sounds";
import { COLORS, RADII, SPACE, TYPE } from "../theme";
import { incrementGamePlayed, incrementStageCleared } from "../utils/stats";

const TUBE_COLORS = [
  "#0EA5E9", "#A855F7", "#F97316", "#10B981", 
  "#EC4899", "#EAB308", "#ef4444", "#6366f1", "#14b8a6"
];

function generateLevel(stage) {
  const capacity = 4;
  const numColors = Math.min(3 + Math.floor(stage / 2), 8);
  const numEmpty = Math.min(2 + Math.floor(stage / 5), 3);
  
  // Start with solved state
  const tubes = [];
  for (let i = 0; i < numColors; i++) {
    tubes.push(Array(capacity).fill(i));
  }
  for (let i = 0; i < numEmpty; i++) {
    tubes.push([]);
  }

  // Scramble by reverse pouring
  const numPours = 20 + stage * 10;
  for (let i = 0; i < numPours; i++) {
    const fromIdx = Math.floor(Math.random() * tubes.length);
    const toIdx = Math.floor(Math.random() * tubes.length);
    
    if (fromIdx !== toIdx) {
      const fromTube = tubes[fromIdx];
      const toTube = tubes[toIdx];
      
      if (fromTube.length > 0 && toTube.length < capacity) {
        // Only reverse pour if it doesn't create a "perfect" stack that shouldn't be separated
        // We just move 1 segment to keep it simple and scrambled
        toTube.push(fromTube.pop());
      }
    }
  }

  return { capacity, tubes };
}

function cloneTubes(tubes) {
  return tubes.map((tube) => [...tube]);
}

function getTopRun(tube) {
  if (!tube.length) return { color: null, count: 0 };
  const color = tube[tube.length - 1];
  let count = 0;
  for (let i = tube.length - 1; i >= 0; i--) {
    if (tube[i] !== color) break;
    count++;
  }
  return { color, count };
}

function canPour(fromTube, toTube, capacity) {
  if (!fromTube.length || toTube.length >= capacity) return false;
  const { color } = getTopRun(fromTube);
  return !toTube.length || toTube[toTube.length - 1] === color;
}

function pour(tubes, fromIndex, toIndex, capacity) {
  const nextTubes = cloneTubes(tubes);
  const fromTube = nextTubes[fromIndex];
  const toTube = nextTubes[toIndex];

  if (!canPour(fromTube, toTube, capacity)) return null;

  const { color, count } = getTopRun(fromTube);
  const availableSpace = capacity - toTube.length;
  const pourCount = Math.min(count, availableSpace);

  for (let index = 0; index < pourCount; index++) {
    fromTube.pop();
    toTube.push(color);
  }

  return nextTubes;
}

function isSolved(tubes, capacity) {
  return tubes.every(tube => 
    !tube.length || (tube.length === capacity && tube.every(color => color === tube[0]))
  );
}

export default function WaterSortGame({ game, onBack, onStageComplete, onStageSelect, progress }) {
  const { stage, setStage, markStageComplete } = useGameStage(game, progress, onStageSelect, onStageComplete);
  
  const [level, setLevel] = useState(() => generateLevel(stage));
  const [tubes, setTubes] = useState(() => cloneTubes(level.tubes));
  const [selectedTube, setSelectedTube] = useState(null);
  const [moves, setMoves] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const newLevel = generateLevel(stage);
    setLevel(newLevel);
    setTubes(cloneTubes(newLevel.tubes));
    setSelectedTube(null);
    setMoves(0);
    setShowModal(false);
    setHasStarted(false);
  }, [stage]);

  const handleTubePress = async (tubeIndex) => {
    if (showModal) return;

    if (!hasStarted) {
      setHasStarted(true);
      await incrementGamePlayed();
    }

    if (selectedTube === null) {
      if (!tubes[tubeIndex].length) {
        Sounds.error();
        return;
      }
      Sounds.tap();
      setSelectedTube(tubeIndex);
      return;
    }

    if (selectedTube === tubeIndex) {
      Sounds.tap();
      setSelectedTube(null);
      return;
    }

    const nextTubes = pour(tubes, selectedTube, tubeIndex, level.capacity);
    if (!nextTubes) {
      Sounds.error();
      setSelectedTube(null);
      return;
    }

    Sounds.success();
    setTubes(nextTubes);
    setSelectedTube(null);
    setMoves(moves + 1);

    if (isSolved(nextTubes, level.capacity)) {
      Sounds.stageClear();
      await markStageComplete();
      await incrementStageCleared(game.id);
      setShowModal(true);
    }
  };

  const resetStage = () => {
    setTubes(cloneTubes(level.tubes));
    setSelectedTube(null);
    setMoves(0);
  };

  return (
    <GameLayout
      game={game}
      onBack={onBack}
      onStageChange={setStage}
      progress={progress}
      stage={stage}
      statusText={`Moves: ${moves}`}
    >
      <View style={styles.board}>
        {tubes.map((tube, index) => (
          <Pressable
            key={`${stage}-${index}`}
            onPress={() => handleTubePress(index)}
            style={[styles.tube, selectedTube === index && styles.selectedTube]}
          >
            {Array.from({ length: level.capacity }, (_, slotIndex) => {
              const colorIdx = tube[level.capacity - 1 - slotIndex];
              return (
                <View key={slotIndex} style={styles.slot}>
                  {colorIdx !== undefined ? (
                    <View style={[styles.liquid, { backgroundColor: TUBE_COLORS[colorIdx] }]} />
                  ) : null}
                </View>
              );
            })}
          </Pressable>
        ))}
      </View>

      <View style={styles.actions}>
        <Pressable onPress={resetStage} style={styles.btn}>
          <Text style={styles.btnText}>Restart Level</Text>
        </Pressable>
      </View>

      <ResultModal
        visible={showModal}
        isWin={true}
        title="Sorted!"
        subtitle="Perfect separation."
        stats={[{ label: "Moves", value: moves }]}
        onNext={() => setStage(stage + 1)}
        accentColor={game.accent}
      />
    </GameLayout>
  );
}

const styles = StyleSheet.create({
  board: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACE.lg,
    justifyContent: "center",
    paddingVertical: SPACE.xl
  },
  tube: {
    backgroundColor: COLORS.surfaceBright,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderColor: COLORS.borderBright,
    borderTopColor: COLORS.surface,
    borderTopWidth: 3,
    borderWidth: 2,
    height: 180,
    justifyContent: "flex-end",
    overflow: "hidden",
    padding: 4,
    width: 56
  },
  selectedTube: {
    borderColor: COLORS.accentLight,
    transform: [{ translateY: -12 }],
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8
  },
  slot: {
    flex: 1,
    justifyContent: "flex-end"
  },
  liquid: {
    borderRadius: 4,
    flex: 1,
    marginVertical: 1
  },
  actions: {
    alignItems: "center",
    marginTop: SPACE.xl
  },
  btn: {
    backgroundColor: COLORS.surfaceBright,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md
  },
  btnText: {
    ...TYPE.bodySm,
    color: COLORS.textPrimary
  }
});
