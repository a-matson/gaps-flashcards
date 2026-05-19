import { motion, type PanInfo, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useState, useCallback } from "react";
import ReactMarkdown from "react-markdown";

import type { Card, SavedItem } from "../hooks/useFlashcardGenerator";

const SWIPE_THRESHOLD = 100;

type FlashcardProps = {
  topic: string;
  card: Card;
  exitDirection: "left" | "right" | null;
  onSwipe: (knows: boolean, card: Card) => void;
  knownItems: SavedItem[];
};

export default function Flashcard({
  topic,
  card,
  exitDirection,
  onSwipe,
  knownItems,
}: FlashcardProps) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const opacity = useTransform(x, [-200, 0, 200], [0.5, 1, 0.5]);

  const stampKnowOpacity = useTransform(x, [20, 100], [0, 1]);
  const stampDontOpacity = useTransform(x, [-20, -100], [0, 1]);
  const stampExplainOpacity = useTransform(y, [-20, -100], [0, 1]);

  const [explanation, setExplanation] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);

  const handleExplain = useCallback(async () => {
    if (explanation !== null || isExplaining) return;
    setIsExplaining(true);
    setExplanation("");

    const prompt = `
  You are an expert tutor strictly teaching the topic of: "${topic}".
  The user needs a concise explanation of the concept: "${card.question}".
  
  User's Current Knowledge Base:
  - Concepts they have already mastered: ${knownItems.length > 0 ? knownItems.map((i) => i.term).join(", ") : "None yet"}
  
  Instructions:
  1. TOPIC ANCHOR: Explain "${card.question}" STRICTLY within the context of the "${topic}" domain.
  2. SCAFFOLDING: Use the concepts the user has already mastered as analogies or building blocks to explain this new concept. 
  3. FOCUS: Do not simply redefine the known concepts; use them only to bridge the gap to the new concept.
  4. FORMAT: Keep the explanation brief, engaging, and accurate (2-3 short paragraphs maximum).
  5. STYLE: Use Markdown formatting (bolding, inline code) to enhance readability.
`;

    try {
      const availability = await LanguageModel.availability();
      if (availability !== "available") {
        throw new Error(`AI is ${availability}`);
      }

      const session = await LanguageModel.create();
      const stream = session.promptStreaming(prompt);

      let acc = "";
      for await (const chunk of stream) {
        acc += chunk;
        setExplanation(acc);
      }
    } catch {
      setExplanation("Failed to generate AI explanation. Please check AI availability.");
    } finally {
      setIsExplaining(false);
    }
  }, [explanation, isExplaining, topic, card.question, knownItems]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > SWIPE_THRESHOLD) {
      onSwipe(true, card);
    } else if (info.offset.x < -SWIPE_THRESHOLD) {
      onSwipe(false, card);
    } else if (info.offset.y < -SWIPE_THRESHOLD) {
      void handleExplain();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") onSwipe(false, card);
      if (e.key === "ArrowRight") onSwipe(true, card);
      if (e.key === "ArrowUp") void handleExplain();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [card, onSwipe, handleExplain]);

  const diffUpper = (card.difficulty || "").toUpperCase();
  let colorClass = "text-[#10b981] bg-[#10b981]/10";
  if (diffUpper.includes("INTERMEDIATE") || diffUpper.includes("MEDIUM"))
    colorClass = "text-blue-400 bg-blue-400/10";
  else if (diffUpper.includes("ADVANCED") || diffUpper.includes("HARD"))
    colorClass = "text-orange-400 bg-orange-400/10";
  else if (diffUpper.includes("EXPERT")) colorClass = "text-red-400 bg-red-400/10";

  return (
    <motion.div
      style={{ x, y, rotate, opacity }}
      drag={true}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.7}
      onDragEnd={handleDragEnd}
      initial={{ scale: 0.95, opacity: 0, y: 20, height: "24rem" }}
      animate={{
        scale: 1,
        opacity: 1,
        y: 0,
        height: explanation !== null || isExplaining ? "36rem" : "24rem",
        transition: { height: { duration: 0.3, ease: "easeInOut" } },
      }}
      exit={{
        x: exitDirection === "left" ? -400 : exitDirection === "right" ? 400 : 0,
        opacity: 0,
        transition: { duration: 0.3, ease: "easeOut" },
      }}
      whileTap={{ cursor: "grabbing" }}
      className="group absolute inset-0 m-auto flex w-full cursor-grab flex-col overflow-hidden rounded-2xl border border-[#27272a] bg-[#121214] p-8 shadow-[0_0_50px_-12px_rgba(16,185,129,0.1)] hover:border-[#3f3f46]"
    >
      <motion.div
        style={{ opacity: stampKnowOpacity }}
        className="pointer-events-none absolute top-12 left-6 z-50 -rotate-12 rounded-lg border-4 border-[#10b981] bg-zinc-950/20 px-4 py-2 text-3xl font-black tracking-widest text-[#10b981] uppercase backdrop-blur-sm"
      >
        KNOW IT
      </motion.div>

      <motion.div
        style={{ opacity: stampDontOpacity }}
        className="pointer-events-none absolute top-12 right-6 z-50 rotate-12 rounded-lg border-4 border-red-500 bg-zinc-950/20 px-4 py-2 text-3xl font-black tracking-widest text-red-500 uppercase backdrop-blur-sm"
      >
        REVIEW
      </motion.div>

      <motion.div
        style={{ opacity: stampExplainOpacity }}
        className="pointer-events-none absolute bottom-12 left-1/2 z-50 -translate-x-1/2 rounded-lg border-4 border-[#3b82f6] bg-zinc-950/20 px-4 py-2 text-3xl font-black tracking-widest text-[#3b82f6] uppercase backdrop-blur-sm"
      >
        EXPLAIN
      </motion.div>

      <div className="pointer-events-none absolute -top-24 -right-24 h-48 w-48 rounded-full bg-[#10b981]/5 blur-3xl transition-all duration-300 group-hover:bg-[#10b981]/10" />

      <div className="pointer-events-none flex shrink-0 flex-col space-y-4">
        <span
          className={`w-fit rounded-md px-2.5 py-1 font-mono text-xs font-semibold tracking-widest uppercase ${colorClass}`}
        >
          {card.difficulty || "Generating..."}
        </span>
        <h2 className="pt-2 text-3xl font-bold tracking-tight wrap-break-word text-white select-none">
          {card.question}
        </h2>
      </div>

      <div className="pointer-events-none mt-4 shrink-0">
        <p className="border-l-2 border-zinc-800 py-1 pl-4 text-sm leading-relaxed text-gray-400 italic">
          {card.context}
        </p>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden">
        {explanation === null && !isExplaining ? (
          <div className="pointer-events-none mt-auto flex items-end justify-center pt-6">
            <p className="animate-pulse text-sm text-zinc-500">Swipe Up ⬆ to Explain</p>
          </div>
        ) : (
          <div
            className="pointer-events-auto w-full flex-1 cursor-auto scrollbar-thin overflow-y-auto pr-2 text-left"
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
          >
            {isExplaining && !explanation && (
              <div className="mt-4 flex justify-center">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#3b82f6] border-t-transparent" />
              </div>
            )}
            {explanation && (
              <div className="mt-4 border-t border-zinc-800/60 pt-4 text-sm leading-relaxed text-gray-300">
                <ReactMarkdown
                  components={{
                    p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                    strong: ({ children }) => (
                      <strong className="font-semibold text-white">{children}</strong>
                    ),
                    em: ({ children }) => <em className="text-gray-400 italic">{children}</em>,
                    code: ({ children }) => (
                      <code className="rounded bg-[#3b82f6]/10 px-1.5 py-0.5 font-mono text-xs text-[#3b82f6]">
                        {children}
                      </code>
                    ),
                    ul: ({ children }) => (
                      <ul className="mb-3 ml-4 list-disc space-y-1">{children}</ul>
                    ),
                    ol: ({ children }) => (
                      <ol className="mb-3 ml-4 list-decimal space-y-1">{children}</ol>
                    ),
                    li: ({ children }) => <li>{children}</li>,
                  }}
                >
                  {explanation}
                </ReactMarkdown>
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
