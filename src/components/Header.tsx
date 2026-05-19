type HeaderProps = {
  topic: string;
  onTopicClick: () => void;
};

function Header({ topic, onTopicClick }: HeaderProps) {
  return (
    <header className="flex w-full max-w-md items-center justify-between border-b border-[#1f2937] pb-4">
      <div className="flex items-center gap-2">
        <span className="bg-linear-to-r from-[#10b981] to-[#3b82f6] bg-clip-text text-xl font-black tracking-tight text-transparent">
          GAPS
        </span>
      </div>
      <button
        onClick={onTopicClick}
        className="max-w-56 cursor-pointer truncate rounded-md px-2 py-1 font-mono text-xs text-gray-500 transition-colors hover:bg-zinc-800 hover:text-white"
        title="Change topic"
      >
        {topic} ✎
      </button>
    </header>
  );
}

export default Header;
