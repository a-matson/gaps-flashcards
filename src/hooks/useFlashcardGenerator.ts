import { useCallback, useEffect, useRef, useState } from "react";

export type Card = { question: string; context: string; difficulty: string };
export type SavedItem = { term: string; difficulty: string };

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
      You are the backend engine for a "Tinder-like" flashcard app.
      Topic: ${topic}

      Current Progress:
      - Known concepts count: ${knownCount}
      - Known: [${knownString}]
      - Not Familiar: [${unfamiliarString}]
      - Already in queue: [${queueString}]

      Determine the next concept to teach. 
      CRITICAL: Base the difficulty on the user's progress. Start with fundamental/easy concepts if they know very few (< 5). Gradually increase the difficulty to Intermediate, Advanced, and Expert as the 'Known concepts count' increases.
      The concept MUST NOT be in the Known, Not Familiar, or queue lists.
      Do not include conversational filler.

      EXAMPLE OF EXACT ALLOWED OUTPUT FORMAT (EXACTLY THREE LINES):
      Closures
      A function that remembers its outer variables
      Intermediate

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
        const lines = accumulatedText
          .split("\n")
          .map((l) => l.trim())
          .filter((l) => l.length > 0);

        const currentQ = lines[0] || "";
        const currentC = lines.length > 1 ? lines[1] : "";
        const currentD = lines.length > 2 ? lines.slice(2).join(" ") : "Determining...";

        setStreamingCard({ question: currentQ, context: currentC, difficulty: currentD });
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
            difficulty: finalLines.length > 2 ? finalLines.slice(2).join(" ") : "Beginner",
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
    if (queue.length < 2 && !fetching) {
      void fetchNextCard();
    }
  }, [topic, queue.length, fetching, fetchNextCard]);

  const popCard = useCallback(() => {
    setQueue((prev) => prev.slice(1));
  }, []);

  const activeCard = queue[0] || streamingCard;

  return { activeCard, fetching, error, popCard };
}
