import { AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

import Flashcard from "./components/Flashcard";
import FooterSection from "./components/FooterSection";
import Header from "./components/Header";
import TopicOverlay from "./components/TopicOverlay";
import { useDeck } from "./hooks/useDeck";
import { useFlashcardGenerator } from "./hooks/useFlashcardGenerator";
import type { Card, SavedItem } from "./types";

function App() {
  const [topic, setTopic] = useState<string | null>(null);
  const [isEditingTopic, setIsEditingTopic] = useState(true);
  const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(null);
  const [proficiency, setProficiency] = useState<number | null>(null);

  const { knownItems, unfamiliarItems, processSwipe } = useDeck(topic);

  const { activeCard, fetching, error, popCard, injectCard } = useFlashcardGenerator(
    topic || "",
    knownItems,
    unfamiliarItems,
  );

  useEffect(() => {
    if (!topic) return;

    if (knownItems.length === 0 && unfamiliarItems.length === 0) {
      setProficiency(0);
      return;
    }

    let isMounted = true;

    const fetchProficiency = async () => {
      setProficiency(0);
      try {
        const availability = await LanguageModel.availability();
        if (availability !== "available") {
          if (isMounted) setProficiency(null);
          return;
        }

        // @ts-expect-error - Chrome Built-in AI API
        const session = await window.LanguageModel.create();

        const prompt = `
          Analyze the user's proficiency for the specific topic: "${topic}".
          
          Current Data:
          - Mastered Concepts: ${knownItems.map((i) => `${i.term} (Diff: ${i.difficulty}%)`).join(", ") || "None"}
          - Struggling Concepts: ${unfamiliarItems.map((i) => `${i.term} (Diff: ${i.difficulty}%)`).join(", ") || "None"}
          
          Task: Calculate a precise proficiency percentage based on the mastered concepts and difficulty levels of mastered vs. struggling concepts and procentage that it covers of the "${topic}" topic
          Respond with EXACTLY ONE LINE containing ONLY a number from 0 to 100. Do not include the '%' sign or any other text.
        `;

        const result = await session.prompt(prompt);
        const match = result.match(/\d+/);
        const score = match ? parseInt(match[0], 10) : NaN;
        if (isMounted) setProficiency(isNaN(score) ? 0 : Math.min(100, Math.max(0, score)));
      } catch (e) {
        console.error("Proficiency estimation failed", e);
        if (isMounted) setProficiency(0);
      }
    };

    fetchProficiency();

    return () => {
      isMounted = false;
    };
  }, [topic, knownItems, unfamiliarItems]);

  const handleSwipe = (knows: boolean, swipedCard?: Card) => {
    if (!swipedCard) return;

    setExitDirection(knows ? "right" : "left");

    setTimeout(() => {
      processSwipe(knows, swipedCard);
      popCard();
      setExitDirection(null);
    }, 10);
  };

  const handleRevisitItem = (item: SavedItem) => {
    injectCard({
      question: item.term,
      context: "Revisiting previously categorized concept.",
      difficulty: item.difficulty,
    });
  };

  return (
    <div className="flex h-dvh flex-col items-center justify-between overflow-hidden bg-[#09090b] p-6 font-sans text-[#edf2f7] selection:bg-[#10b981]/30">
      <AnimatePresence>
        {isEditingTopic && (
          <TopicOverlay
            currentTopic={topic}
            onSelect={(t) => {
              setTopic(t);
              setIsEditingTopic(false);
            }}
            onCancel={topic ? () => setIsEditingTopic(false) : undefined}
          />
        )}
      </AnimatePresence>

      <Header
        topic={topic || "Select a Topic"}
        onTopicClick={() => setIsEditingTopic(true)}
        proficiency={proficiency}
      />

      <main className="relative my-8 flex w-full max-w-md flex-1 flex-col items-center justify-center">
        {error && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 text-center">
            <span className="text-3xl">⚠️</span>
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {!activeCard && fetching && !error && topic && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#10b981] border-t-transparent" />
            <p className="animate-pulse font-mono text-xs tracking-wider text-gray-500 uppercase">
              Generating Next Concept...
            </p>
          </div>
        )}

        <div className="relative flex w-full flex-1 items-center justify-center">
          <AnimatePresence mode="popLayout">
            {activeCard && topic && !isEditingTopic && (
              <Flashcard
                key={activeCard.question}
                topic={topic}
                card={activeCard}
                exitDirection={exitDirection}
                onSwipe={handleSwipe}
                knownItems={knownItems}
              />
            )}
          </AnimatePresence>
        </div>
      </main>

      <footer className="grid w-full max-w-md grid-cols-2 gap-4 border-t border-[#1f2937] pt-4 font-mono text-xs text-gray-500">
        <FooterSection items={knownItems} type="known" onItemClick={handleRevisitItem} />
        <FooterSection items={unfamiliarItems} type="unfamiliar" onItemClick={handleRevisitItem} />
      </footer>
    </div>
  );
}

export default App;
