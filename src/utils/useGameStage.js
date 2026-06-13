import { useCallback, useMemo, useState } from "react";

export function useGameStage(game, progress, onStageSelect, onStageComplete) {
  const [stage, setStage] = useState(progress?.currentStage || 1);

  const completedStages = useMemo(
    () => new Set(progress?.completedStages || []),
    [progress?.completedStages]
  );

  const chooseStage = useCallback(
    async (nextStage) => {
      setStage(nextStage);
      await onStageSelect(game.id, nextStage);
    },
    [game.id, onStageSelect]
  );

  const markStageComplete = useCallback(async () => {
    await onStageComplete(game.id, stage);
  }, [game.id, onStageComplete, stage]);

  return {
    stage,
    setStage: chooseStage,
    completedStages,
    isStageComplete: completedStages.has(stage),
    markStageComplete
  };
}
