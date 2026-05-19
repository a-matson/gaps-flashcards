import { AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

import Flashcard from "./components/Flashcard";
import FooterSection from "./components/FooterSection";
import Header from "./components/Header";
import TopicOverlay from "./components/TopicOverlay";
import { useFlashcardGenerator } from "./hooks/useFlashcardGenerator";
import type { SavedItem, Card } from "./types";
import { loadProgress, saveProgress } from "./utils/storage";

function App() {
  const [topic, setTopic] = useState<string | null>(null);
  const [isEditingTopic, setIsEditingTopic] = useState(true);

  const [knownItems, setKnownItems] = useState<SavedItem[]>([]);
  const [unfamiliarItems, setUnfamiliarItems] = useState<SavedItem[]>([]);
  const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(null);

  const [proficiency, setProficiency] = useState<string>("None (No data)");

  const { activeCard, fetching, error, popCard } = useFlashcardGenerator(
    topic || "",
    knownItems,
    unfamiliarItems,
  );

  useEffect(() => {
    if (topic) {
      saveProgress(topic, knownItems, unfamiliarItems);
    }
  }, [topic, knownItems, unfamiliarItems]);

  useEffect(() => {
    if (!topic) return;

    // Assume no proficiency if there is no data
    if (knownItems.length === 0 && unfamiliarItems.length === 0) {
      setProficiency("None (No data)");
      return;
    }

    let isMounted = true;

    const fetchProficiency = async () => {
      setProficiency("Estimating...");
      try {
        const availability = await LanguageModel.availability();
        if (availability === "unavailable") {
          if (isMounted) setProficiency("AI Unavailable");
          return;
        }

        const session = await LanguageModel.create();

        const prompt = `
          You are an expert tutor evaluating a student's proficiency in: "${topic}".
          Mastered concepts: ${knownItems.length > 0 ? knownItems.map((i) => i.term).join(", ") : "None"}
          Reviewing/Struggling concepts: ${unfamiliarItems.length > 0 ? unfamiliarItems.map((i) => i.term).join(", ") : "None"}
          
          Based ONLY on the above data, estimate the user's overall proficiency.
          Respond with EXACTLY ONE short phrase (e.g., "Absolute Beginner", "Novice", "Solid Fundamentals", "Intermediate", "Advanced"). 
          Do not include conversational filler, markdown, or explanations.
        `;

        const result = await session.prompt(prompt);
        if (isMounted) setProficiency(result.trim());
      } catch (e) {
        console.error("Proficiency estimation failed", e);
        if (isMounted) setProficiency("Error estimating");
      }
    };

    fetchProficiency();

    return () => {
      isMounted = false;
    };
  }, [topic, knownItems.length, unfamiliarItems.length]);

  const handleTopicSelect = (newTopic: string) => {
    if (newTopic !== topic) {
      setTopic(newTopic);
      const { known, unfamiliar } = loadProgress(newTopic);
      setKnownItems(known);
      setUnfamiliarItems(unfamiliar);
    }
    setIsEditingTopic(false);
  };

  const handleSwipe = (knows: boolean, swipedCard?: Card) => {
    if (!swipedCard) return;

    setExitDirection(knows ? "right" : "left");

    const savedItem: SavedItem = {
      term: swipedCard.question,
      difficulty: swipedCard.difficulty,
    };

    setTimeout(() => {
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

      popCard();
      setExitDirection(null);
    }, 10);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-between overflow-hidden bg-[#09090b] p-6 font-sans text-[#edf2f7] selection:bg-[#10b981]/30">
      <AnimatePresence>
        {isEditingTopic && (
          <TopicOverlay
            currentTopic={topic}
            onSelect={handleTopicSelect}
            onCancel={topic ? () => setIsEditingTopic(false) : undefined}
          />
        )}
      </AnimatePresence>

      <Header
        topic={topic || "Select a Topic"}
        onTopicClick={() => setIsEditingTopic(true)}
        proficiency={topic ? proficiency : undefined}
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
        <FooterSection
          label="Mastered"
          items={knownItems.map((i) => `${i.term} (${i.difficulty})`)}
          type="known"
        />
        <FooterSection
          label="Review Later"
          items={unfamiliarItems.map((i) => `${i.term} (${i.difficulty})`)}
          type="unfamiliar"
        />
      </footer>
    </div>
  );
}

export default App;
