import { useCallback, useEffect, useRef, useState } from "react";

import type { SavedItem, Card } from "../types";

function parseFlashcardText(text: string): Card {
  const lines = text
    .split("\n")
    .map((l) => l.trim().replace(/^\*\*|\*\*$/g, ""))
    .filter((l) => l.length > 0);

  let question = "";
  let context = "";
  let difficulty = 10;

  for (const line of lines) {
    const qMatch = line.match(
      /^(?:(?:\d+\.\s*)?(?:\*\*?)?(?:Q|Question|Concept|Front)[:.]?\s*(?:\*\*?)?\s*)(.*)/i,
    );
    const aMatch = line.match(
      /^(?:(?:\d+\.\s*)?(?:\*\*?)?(?:A|Answer|Context|Definition|Back)[:.]?\s*(?:\*\*?)?\s*)(.*)/i,
    );
    const dMatch = line.match(
      /^(?:(?:\d+\.\s*)?(?:\*\*?)?(?:D|Difficulty)[:.]?\s*(?:\*\*?)?\s*)(\d+)/i,
    );

    if (qMatch) question = qMatch[1].trim();
    else if (aMatch) context = aMatch[1].trim();
    else if (dMatch) difficulty = parseInt(dMatch[1], 10);
  }

  // Fallback: if LLM ignored prefixes completely, just take the first two lines
  if (!question && lines.length > 0) {
    question = lines[0].replace(/^[*#-]\s*/, "").replace(/^(?:Q|A):\s*/i, "");
  }
  if (!context && lines.length > 1) {
    context = lines[1].replace(/^[*#-]\s*/, "").replace(/^(?:Q|A):\s*/i, "");
  }
  if (difficulty === 10 && lines.length > 2) {
    const diffMatch = lines[2].match(/\d+/);
    if (diffMatch) difficulty = parseInt(diffMatch[0], 10);
  }

  return { question: question || "", context: context || "", difficulty: difficulty || 0 };
}

export function useFlashcardGenerator(
  topic: string,
  knownItems: SavedItem[],
  unfamiliarItems: SavedItem[],
) {
  const [queue, setQueue] = useState<Card[]>([]);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [streamingCard, setStreamingCard] = useState<Card | null>(null);
  const fetchingRef = useRef(false);

  useEffect(() => {
    setQueue([]);
    setStreamingCard(null);
    setError(null);
  }, [topic]);

  const fetchNextCard = useCallback(async () => {
    if (!topic || fetchingRef.current) return;
    fetchingRef.current = true;
    setFetching(true);
    setError(null);

    const knownString = knownItems.length > 0 ? knownItems.map((i) => i.term).join(", ") : "None";
    const unfamiliarString =
      unfamiliarItems.length > 0 ? unfamiliarItems.map((i) => i.term).join(", ") : "None";
    const queueString = queue.map((q) => q.question).join(", ");
    const knownCount = knownItems.length;

    const dynamicPrompt = `
  You are an expert curriculum generator for a spaced-repetition flashcard app.
  Target Topic: Strictly and exclusively "${topic}"

  User's Current Progress:
  - Known concepts (${knownCount}): [${knownString}]
  - Review Later: [${unfamiliarString}]
  - Upcoming Queue: [${queueString}]

  Task: Generate EXACTLY ONE new flashcard concept for the Target Topic.

  CRITICAL CONSTRAINTS:
  1. STRICT DEDUPLICATION: The new concept MUST NOT be semantically identical, a synonym, or a mere rewording of ANY concept in the Known, Review Later, or Upcoming Queue lists.
  2. TOPIC PRECISION: The concept must be highly specific to "${topic}". Do not include generic tangential topics.
  3. ADAPTIVE DIFFICULTY: Consider the difficulty of the topic within context of "${topic}" and give this estimate a number 0-100 where 0 is the easierst concept in the topic and 100 the most advanced topic.

  EXAMPLE OF EXACT ALLOWED OUTPUT FORMAT (EXACTLY THREE LINES, NO MARKDOWN, NO CONVERSATION):
  Q: Virtual DOM
  A: A lightweight, in-memory representation of the actual DOM used by React to optimize rendering performance.
  D: 45

  Your response:
`;

    try {
      const availability = await LanguageModel.availability();
      if (availability === "unavailable") {
        throw new Error(`AI is unavailable. Check Chrome flags.`);
      }

      const session = await LanguageModel.create({
        monitor(m) {
          m.addEventListener("downloadprogress", (e) => {
            console.log(`Downloaded ${e.loaded * 100}%`);
          });
        },
      });
      const stream = session.promptStreaming(dynamicPrompt);

      let accumulatedText = "";

      for await (const chunk of stream) {
        accumulatedText += chunk;

        const parsed = parseFlashcardText(accumulatedText);

        setStreamingCard(parsed);
      }

      setQueue((prev) => {
        const finalLines = accumulatedText
          .split("\n")
          .map((l) => l.trim())
          .filter((l) => l.length > 0);

        return [
          ...prev,
          {
            question: finalLines[0] || "Unknown Concept",
            context: finalLines.length > 1 ? finalLines[1] : "No context provided.",
            difficulty:
              finalLines.length > 2 ? parseInt(finalLines[2].replace(/\D/g, "")) || 10 : 10,
          },
        ];
      });
      setStreamingCard(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate card");
    } finally {
      setFetching(false);
      fetchingRef.current = false;
    }
  }, [topic, knownItems, unfamiliarItems, queue]);

  useEffect(() => {
    if (!topic) return;
    if (queue.length < 2 && !fetching) void fetchNextCard();
  }, [topic, queue.length, fetching, fetchNextCard]);

  const popCard = useCallback(() => {
    setQueue((prev) => prev.slice(1));
  }, []);

  const injectCard = useCallback((card: Card) => {
    setQueue((prev) => [card, ...prev.filter((c) => c.question !== card.question)]);
  }, []);

  const activeCard = queue[0] || streamingCard;

  return { activeCard, fetching, error, popCard, injectCard };
}
