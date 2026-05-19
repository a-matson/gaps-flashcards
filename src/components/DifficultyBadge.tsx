import { getProficiencyLabel } from "../utils";

export default function DifficultyBadge({ percentage }: { percentage: number }) {
  let level = 1;
  let color = "bg-[#10b981]";

  if (percentage >= 30 && percentage < 75) {
    level = 2;
    color = "bg-yellow-400";
  } else if (percentage >= 75) {
    level = 3;
    color = "bg-red-500";
  }

  const label = getProficiencyLabel(percentage);

  return (
    <div className="flex shrink-0 items-center gap-2" title={`${label} (${percentage}%)`}>
      <div className="flex h-3 items-end gap-0.5">
        <div className={`h-1.5 w-1 rounded-sm ${level >= 1 ? color : "bg-zinc-700"}`} />
        <div className={`h-2 w-1 rounded-sm ${level >= 2 ? color : "bg-zinc-700"}`} />
        <div className={`h-3 w-1 rounded-sm ${level >= 3 ? color : "bg-zinc-700"}`} />
      </div>
    </div>
  );
}
