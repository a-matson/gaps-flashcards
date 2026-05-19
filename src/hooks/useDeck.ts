import { useState, useEffect, useCallback } from "react";

import type { Card, SavedItem } from "../types";
import { loadProgress, saveProgress } from "../utils/storage";

export function useDeck(topic: string | null) {
  const [knownItems, setKnownItems] = useState<SavedItem[]>([]);
  const [unfamiliarItems, setUnfamiliarItems] = useState<SavedItem[]>([]);

  useEffect(() => {
    if (topic) {
      const { known, unfamiliar } = loadProgress(topic);
      setKnownItems(known);
      setUnfamiliarItems(unfamiliar);
    }
  }, [topic]);

  useEffect(() => {
    if (topic) {
      saveProgress(topic, knownItems, unfamiliarItems);
    }
  }, [topic, knownItems, unfamiliarItems]);

  const processSwipe = useCallback((knows: boolean, swipedCard: Card) => {
    const savedItem: SavedItem = {
      term: swipedCard.question,
      difficulty: swipedCard.difficulty,
    };

    if (knows) {
      setKnownItems((prev) =>
        Array.from(new Map([...prev, savedItem].map((i) => [i.term, i])).values()),
      );
      setUnfamiliarItems((prev) => prev.filter((i) => i.term !== savedItem.term));
    } else {
      setUnfamiliarItems((prev) =>
        Array.from(new Map([...prev, savedItem].map((i) => [i.term, i])).values()),
      );
      setKnownItems((prev) => prev.filter((i) => i.term !== savedItem.term));
    }
  }, []);

  return { knownItems, unfamiliarItems, processSwipe };
}
