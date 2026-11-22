export default function ReviewAvatar({ author }: { author: string }) {
  const name = author.match(/\p{L}[\p{L}\p{M}]*/u)?.[0] || "User";
  const initial = Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(name))[0].segment.toLocaleUpperCase();

  return <div data-review-avatar className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#eee9df] font-serif text-lg text-[#766347]" aria-hidden="true">{initial}</div>;
}
