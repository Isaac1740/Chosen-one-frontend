export function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-3">
      <div
        aria-hidden="true"
        className="grid size-8.5 shrink-0 place-items-center rounded-[11px] bg-accent text-[15px] font-bold text-white"
      >
        T.
      </div>
      <div>
        <div className="text-[17px] leading-tight font-bold tracking-tight">TheChosenOne</div>
        <div className="text-eyebrow tracking-normal text-muted">production workspace</div>
      </div>
    </div>
  );
}
