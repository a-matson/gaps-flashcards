import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

type Card = { question: string; context: string };

export function useFlashcardGenerator(
  topic: string,
  knownItems: string[],
  unfamiliarItems: string[],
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

    const knownString = knownItems.length > 0 ? knownItems.join(", ") : "None";
    const unfamiliarString = unfamiliarItems.length > 0 ? unfamiliarItems.join(", ") : "None";
    const queueString = queue.map((q) => q.question).join(", ");

    const dynamicPrompt = `
      You are the backend engine for a "Tinder-like" flashcard app.
      Topic: ${topic}

      Current Progress:
      - Known: [${knownString}]
      - Not Familiar: [${unfamiliarString}]
      - Already in queue: [${queueString}]

      Return exactly ONE new term or concept related to the topic that is NOT in the lists above.
      Do not include conversational filler.
      EXAMPLE OF EXACT ALLOWED OUTPUT FORMAT (EXACTLY TWO LINES):
      Closures
      A function that remembers its outer variables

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
        const currentC = lines.slice(1).join(" ");

        setStreamingCard({ question: currentQ, context: currentC });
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
            context: finalLines.slice(1).join(" ") || "No context provided.",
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
