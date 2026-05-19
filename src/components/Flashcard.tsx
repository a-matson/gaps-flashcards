import { motion, type PanInfo, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useState } from "react";

const SWIPE_THRESHOLD = 100;

type FlashcardProps = {
  topic: string;
  card: { question: string; context: string };
  exitDirection: "left" | "right" | null;
  onSwipe: (knows: boolean, item: string) => void;
  knownItems: string[];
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

  const handleExplain = async () => {
    if (explanation !== null || isExplaining) return;
    setIsExplaining(true);
    setExplanation("");

    const prompt = `
      Topic: ${topic}
      Concept: ${card.question}
      User already knows: ${knownItems.length > 0 ? knownItems.join(", ") : "Nothing yet"}
      
      Explain this concept clearly and concisely. Since you know what the user already understands, 
      relate the explanation to their known concepts if possible. Keep it brief and engaging.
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
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > SWIPE_THRESHOLD) {
      onSwipe(true, card.question);
    } else if (info.offset.x < -SWIPE_THRESHOLD) {
      onSwipe(false, card.question);
    } else if (info.offset.y < -SWIPE_THRESHOLD) {
      void handleExplain();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") onSwipe(false, card.question);
      if (e.key === "ArrowRight") onSwipe(true, card.question);
      if (e.key === "ArrowUp") void handleExplain();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [card.question, onSwipe, explanation, isExplaining]);

  return (
    <motion.div
      style={{ x, y, rotate, opacity }}
      drag={true}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.7}
      onDragEnd={handleDragEnd}
      initial={{ scale: 0.95, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{
        x: exitDirection === "left" ? -400 : exitDirection === "right" ? 400 : 0,
        opacity: 0,
        scale: 0.9,
        transition: { duration: 0.2 },
      }}
      whileTap={{ cursor: "grabbing" }}
      className="group absolute inset-0 flex w-full cursor-grab flex-col justify-between overflow-hidden rounded-2xl border border-[#27272a] bg-[#121214] p-8 shadow-[0_0_50px_-12px_rgba(16,185,129,0.1)] hover:border-[#3f3f46]"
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

      <div className="pointer-events-none space-y-4">
        <span className="rounded-md bg-[#10b981]/10 px-2.5 py-1 font-mono text-xs font-semibold tracking-widest text-[#10b981] uppercase">
          Advanced Concept
        </span>
        <h2 className="pt-2 text-3xl font-bold tracking-tight wrap-break-word text-white select-none">
          {card.question}
        </h2>
      </div>

      <div className="pointer-events-none mt-4 flex flex-1 flex-col items-center justify-end overflow-hidden pb-4">
        {explanation === null && !isExplaining ? (
          <p className="animate-pulse text-sm text-zinc-500">Swipe Up ⬆ to Explain</p>
        ) : (
          <div className="w-full flex-1 scrollbar-thin overflow-y-auto text-left">
            {isExplaining && !explanation && (
              <div className="mt-4 h-5 w-5 animate-spin rounded-full border-2 border-[#3b82f6] border-t-transparent" />
            )}
            {explanation && (
              <p className="border-l-2 border-[#3b82f6]/50 py-1 pl-4 text-sm leading-relaxed text-gray-300 italic">
                {explanation}
              </p>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
