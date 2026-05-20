import type { SavedItem } from "../types";
import DifficultyBadge from "./DifficultyBadge";

type FooterType = "known" | "unfamiliar";

type FooterSectionProps = {
  items: SavedItem[];
  type: FooterType;
  onItemClick: (item: SavedItem) => void;
};

const data: { [k in FooterType]: [string, string, string] } = {
  known: ["text-[#10b981]", "border-[#10b981]", "Mastered"],
  unfamiliar: ["text-red-400", "border-red-500/50", "Review Later"],
};

function FooterSection({ items, type, onItemClick }: FooterSectionProps) {
  const [textColor, borderColor, label] = data[type];
  return (
    <div className="flex min-h-0 flex-col">
      <div className="mb-2 flex justify-between px-1 text-zinc-400">
        <span className="uppercase">{label}</span>
        <span className={`font-bold ${textColor}`}>{items.length}</span>
      </div>
      <div className="max-h-24 scrollbar-thin space-y-1 overflow-y-auto rounded-lg border border-zinc-900 bg-zinc-950/50 p-2">
        {items.length > 0 &&
          items.map((item, idx) => (
            <div
              key={idx}
              onClick={() => onItemClick(item)}
              className={`flex items-center justify-between rounded border-l ${borderColor} cursor-pointer bg-zinc-900/40 px-2 py-1.5 text-zinc-300 hover:bg-zinc-800`}
            >
              <span className="truncate pr-2 text-xs">{item.term}</span>
              <DifficultyBadge percentage={item.difficulty} />
            </div>
          ))}
      </div>
    </div>
  );
}

export default FooterSection;
