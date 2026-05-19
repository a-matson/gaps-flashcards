import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import { STORAGE_KEY, deleteTopic } from "../utils/storage";

export default function TopicOverlay({
  currentTopic,
  onSelect,
  onCancel,
}: {
  currentTopic: string | null;
  onSelect: (topic: string) => void;
  onCancel?: () => void;
}) {
  const [input, setInput] = useState(currentTopic || "");
  const [savedTopics, setSavedTopics] = useState<string[]>([]);

  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      setSavedTopics(Object.keys(data));
    } catch {
      // Ignore parse errors
    }
  }, []);

  const handleDeleteTopic = (topicToDelete: string) => {
    if (window.confirm(`Are you sure you want to delete the topic "${topicToDelete}"?`)) {
      deleteTopic(topicToDelete);
      setSavedTopics((prev) => prev.filter((t) => t !== topicToDelete));

      // Clear the input if they deleted the topic they were currently typing/viewing
      if (input === topicToDelete) {
        setInput("");
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/80 p-4 backdrop-blur-md"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="w-full max-w-md rounded-2xl border border-[#27272a] bg-[#121214] p-8 shadow-2xl"
      >
        <h2 className="text-2xl font-bold tracking-tight text-white">What do you want to learn?</h2>
        <p className="mt-2 text-sm text-gray-400">Enter a topic to generate advanced flashcards.</p>

        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) onSelect(input.trim());
          }}
        >
          <input
            type="text"
            autoFocus
            placeholder="e.g., Rust Ownership, React Hooks..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-white placeholder:text-zinc-600 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981] focus:outline-none"
          />
          <div className="mt-4 flex gap-3">
            {currentTopic && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-1/3 cursor-pointer rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 font-bold text-white transition-all hover:bg-zinc-700"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={!input.trim()}
              className="flex-1 cursor-pointer rounded-xl bg-[#10b981] px-4 py-3 font-bold text-zinc-950 transition-all hover:bg-[#059669] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#10b981]"
            >
              {currentTopic ? "Update Topic" : "Start Swiping"}
            </button>
          </div>
        </form>

        {savedTopics.length > 0 && (
          <div className="mt-8 border-t border-zinc-800 pt-6">
            <p className="mb-3 text-xs font-semibold tracking-wider text-gray-500 uppercase">
              Continue Studying
            </p>
            <div className="flex flex-wrap gap-2">
              {savedTopics.map((t) => (
                <div
                  key={t}
                  className="flex items-center overflow-hidden rounded-full border border-zinc-700 bg-zinc-800/50 text-xs font-medium text-zinc-300 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelect(t)}
                    className="cursor-pointer px-3 py-1.5 hover:bg-zinc-700 hover:text-white focus:outline-none"
                  >
                    {t}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTopic(t)}
                    className="cursor-pointer border-l border-zinc-700 px-2 py-1.5 text-zinc-500 transition-colors hover:bg-red-500/20 hover:text-red-400 focus:outline-none"
                    title="Delete topic"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
