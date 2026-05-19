import { AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

import Flashcard from "./components/Flashcard";
import FooterSection from "./components/FooterSection";
import Header from "./components/Header";
import TopicOverlay from "./components/TopicOverlay";
import { useFlashcardGenerator } from "./hooks/useFlashcardGenerator";
import { loadProgress, saveProgress } from "./utils/storage";

function App() {
  const [topic, setTopic] = useState<string | null>(null);
  const [isEditingTopic, setIsEditingTopic] = useState(true);

  const [knownItems, setKnownItems] = useState<string[]>([]);
  const [unfamiliarItems, setUnfamiliarItems] = useState<string[]>([]);
  const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(null);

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

  const handleTopicSelect = (newTopic: string) => {
    if (newTopic !== topic) {
      setTopic(newTopic);
      const { known, unfamiliar } = loadProgress(newTopic);
      setKnownItems(known);
      setUnfamiliarItems(unfamiliar);
    }
    setIsEditingTopic(false);
  };

  const handleSwipe = (knows: boolean, item?: string) => {
    if (!item) return;

    setExitDirection(knows ? "right" : "left");

    setTimeout(() => {
      if (knows) {
        setKnownItems((prev) => Array.from(new Set([...prev, item])));
        setUnfamiliarItems((prev) => prev.filter((i) => i !== item));
      } else {
        setUnfamiliarItems((prev) => Array.from(new Set([...prev, item])));
        setKnownItems((prev) => prev.filter((i) => i !== item));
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

      <Header topic={topic || "Select a Topic"} onTopicClick={() => setIsEditingTopic(true)} />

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
        <FooterSection label="Mastered" items={knownItems} type="known" />
        <FooterSection label="Review Later" items={unfamiliarItems} type="unfamiliar" />
      </footer>
    </div>
  );
}

export default App;
