export const STORAGE_KEY = "gaps_progress";

type StorageData = { known: string[]; unfamiliar: string[] };

export const loadProgress = (targetTopic: string): StorageData => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const topicData = data[targetTopic] || { known: [], unfamiliar: [] };

    return {
      known: Array.from(new Set(topicData.known || [])),
      unfamiliar: Array.from(new Set(topicData.unfamiliar || [])),
    };
  } catch {
    return { known: [], unfamiliar: [] };
  }
};

export const saveProgress = (targetTopic: string, known: string[], unfamiliar: string[]) => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    data[targetTopic] = {
      known: Array.from(new Set(known)),
      unfamiliar: Array.from(new Set(unfamiliar)),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to save progress", e);
  }
};
