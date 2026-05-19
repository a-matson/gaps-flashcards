import type { SavedItem } from "../hooks/useFlashcardGenerator";

export const STORAGE_KEY = "gaps_progress";

export const loadProgress = (targetTopic: string) => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const topicData = data[targetTopic] || { known: [], unfamiliar: [] };

    const mapItem = (item: any): SavedItem => {
      if (typeof item === "string") return { term: item, difficulty: "Unknown" };
      return item as SavedItem;
    };

    const known = (topicData.known || []).map(mapItem);
    const unfamiliar = (topicData.unfamiliar || []).map(mapItem);

    const uniqueKnown = Array.from(
      new Map(known.map((i: SavedItem) => [i.term, i])).values(),
    ) as SavedItem[];
    const uniqueUnfamiliar = Array.from(
      new Map(unfamiliar.map((i: SavedItem) => [i.term, i])).values(),
    ) as SavedItem[];

    return { known: uniqueKnown, unfamiliar: uniqueUnfamiliar };
  } catch {
    return { known: [], unfamiliar: [] };
  }
};

export const saveProgress = (targetTopic: string, known: SavedItem[], unfamiliar: SavedItem[]) => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");

    data[targetTopic] = {
      known: Array.from(new Map(known.map((i) => [i.term, i])).values()),
      unfamiliar: Array.from(new Map(unfamiliar.map((i) => [i.term, i])).values()),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to save progress", e);
  }
};

export const deleteTopic = (targetTopic: string) => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    delete data[targetTopic];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to delete progress", e);
  }
};
