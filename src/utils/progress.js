import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "brain-games-progress-v1";

function createGameProgress() {
  return {
    highestStage: 1,
    currentStage: 1,
    completedStages: [],
    lastPlayedAt: null
  };
}

function clampStage(stage) {
  return Math.max(1, stage);
}

function getGameById(games, gameId) {
  return games.find((game) => game.id === gameId);
}

export function getDefaultProgress(games) {
  return games.reduce((acc, game) => {
    acc[game.id] = createGameProgress();
    return acc;
  }, {});
}

export function normalizeProgress(games, storedProgress = {}) {
  return games.reduce((acc, game) => {
    const stored = storedProgress[game.id] || {};
    const highestStage = clampStage(stored.highestStage || 1);
    const currentStage = clampStage(stored.currentStage || highestStage);
    const completedStages = Array.isArray(stored.completedStages)
      ? stored.completedStages
          .filter((stage) => Number.isInteger(stage) && stage >= 1)
          .filter((stage, index, stages) => stages.indexOf(stage) === index)
      : [];

    acc[game.id] = {
      highestStage,
      currentStage: Math.min(currentStage, highestStage),
      completedStages,
      lastPlayedAt: stored.lastPlayedAt || null
    };

    return acc;
  }, {});
}

export async function loadProgress(games) {
  try {
    const rawProgress = await AsyncStorage.getItem(STORAGE_KEY);
    if (!rawProgress) {
      return getDefaultProgress(games);
    }

    return normalizeProgress(games, JSON.parse(rawProgress));
  } catch (error) {
    console.warn("Unable to load progress", error);
    return getDefaultProgress(games);
  }
}

async function persistProgress(nextProgress) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextProgress));
  return nextProgress;
}

export async function selectStage(progress, games, gameId, stage) {
  const game = getGameById(games, gameId);
  if (!game) {
    return progress;
  }

  const current = progress[gameId] || createGameProgress();
  const chosenStage = clampStage(stage, current.highestStage || 1);
  const nextProgress = {
    ...progress,
    [gameId]: {
      ...current,
      currentStage: chosenStage,
      lastPlayedAt: new Date().toISOString()
    }
  };

  return persistProgress(nextProgress);
}

export async function completeStage(progress, games, gameId, stage) {
  const game = getGameById(games, gameId);
  if (!game) {
    return progress;
  }

  const current = progress[gameId] || createGameProgress();
  const completedStages = [...new Set([...(current.completedStages || []), stage])].sort(
    (a, b) => a - b
  );
  const nextStage = clampStage(stage + 1);
  const highestStage = Math.max(current.highestStage || 1, nextStage);
  const nextProgress = {
    ...progress,
    [gameId]: {
      ...current,
      completedStages,
      highestStage,
      currentStage: nextStage,
      lastPlayedAt: new Date().toISOString()
    }
  };

  return persistProgress(nextProgress);
}

export async function resetAllProgress(games) {
  const nextProgress = getDefaultProgress(games);
  await persistProgress(nextProgress);
  return nextProgress;
}
