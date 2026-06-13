import AsyncStorage from "@react-native-async-storage/async-storage";

const STATS_KEY = "brain-games-lifetime-stats-v1";

export async function loadStats() {
  try {
    const rawStats = await AsyncStorage.getItem(STATS_KEY);
    if (!rawStats) {
      return {
        gamesPlayed: 0,
        stagesCleared: 0,
        bestStreaks: {}
      };
    }
    return JSON.parse(rawStats);
  } catch (error) {
    console.warn("Unable to load stats", error);
    return { gamesPlayed: 0, stagesCleared: 0, bestStreaks: {} };
  }
}

export async function incrementGamePlayed() {
  const stats = await loadStats();
  stats.gamesPlayed += 1;
  await AsyncStorage.setItem(STATS_KEY, JSON.stringify(stats));
  return stats;
}

export async function incrementStageCleared(gameId) {
  const stats = await loadStats();
  stats.stagesCleared += 1;
  if (!stats.bestStreaks[gameId]) {
    stats.bestStreaks[gameId] = 0;
  }
  stats.bestStreaks[gameId] += 1;
  await AsyncStorage.setItem(STATS_KEY, JSON.stringify(stats));
  return stats;
}

export async function resetStats() {
  const emptyStats = { gamesPlayed: 0, stagesCleared: 0, bestStreaks: {} };
  await AsyncStorage.setItem(STATS_KEY, JSON.stringify(emptyStats));
  return emptyStats;
}
