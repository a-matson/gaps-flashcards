import { useCallback, useEffect, useRef, useState } from "react";

type Card = { question: string; context: string };

// 1. Define your filler mock data
const MOCK_CARDS: Card[] = [
  {
    question: "Event Delegation",
    context:
      "A pattern based on Event Bubbling where you attach a single event listener to a parent element to manage events for all its descendants.",
  },
  {
    question: "Currying",
    context:
      "A functional programming technique where a function with multiple arguments is transformed into a sequence of nesting functions, each taking a single argument.",
  },
  {
    question: "Memoization",
    context:
      "An optimization technique used primarily to speed up computer programs by storing the results of expensive function calls and returning the cached result when the same inputs occur again.",
  },
  {
    question: "Generators",
    context:
      "Functions that can be paused and resumed, yielding multiple values one by one, using the function* syntax and the yield keyword.",
  },
  {
    question: "WeakMap",
    context:
      "A collection of key/value pairs where the keys must be objects and the values can be arbitrary values. The object references are weakly held, allowing for garbage collection if there are no other references.",
  },
  {
    question: "Proxy",
    context:
      "An object that wraps another object and intercepts operations like reading/writing properties, allowing you to define custom behavior for fundamental operations.",
  },
  {
    question: "Temporal Dead Zone (TDZ)",
    context:
      "The period of execution where variables declared with let and const cannot be accessed before their initialization.",
  },
];

export function useFlashcardGenerator(
  _topic: string,
  knownItems: string[],
  unfamiliarItems: string[],
) {
  const [queue, setQueue] = useState<Card[]>([]);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [streamingCard] = useState<Card | null>(null);
  const fetchingRef = useRef(false);

  const fetchNextCard = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setFetching(true);
    setError(null);

    try {
      // 2. Simulate a network/generation delay (1.5 seconds)
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // 3. Filter out cards we've already seen
      const availableCards = MOCK_CARDS.filter(
        (card) =>
          !knownItems.includes(card.question) &&
          !unfamiliarItems.includes(card.question) &&
          !queue.some((q) => q.question === card.question),
      );

      let nextCard: Card;

      if (availableCards.length > 0) {
        // Pick a random card from the remaining available mock cards
        const randomIndex = Math.floor(Math.random() * availableCards.length);
        nextCard = availableCards[randomIndex];
      } else {
        // Fallback if we run out of mock data
        nextCard = {
          question: "Out of Mock Data",
          context:
            "You've swiped through all the filler cards! Add more to MOCK_CARDS to keep going.",
        };
      }

      setQueue((prev) => [...prev, nextCard]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate card");
    } finally {
      setFetching(false);
      fetchingRef.current = false;
    }
  }, [knownItems, unfamiliarItems, queue]);

  // Keep the queue populated with at least 2 cards
  useEffect(() => {
    if (queue.length < 2 && !fetching) {
      void fetchNextCard();
    }
  }, [queue.length, fetching, fetchNextCard]);

  const popCard = useCallback(() => {
    setQueue((prev) => prev.slice(1));
  }, []);

  const activeCard = queue[0] || streamingCard;

  return { activeCard, fetching, error, popCard };
}
