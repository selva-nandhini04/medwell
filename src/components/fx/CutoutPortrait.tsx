/** A person cut out of their photo, in black and white, rising over a brand-purple circle
 *  (from the clinic's own posters). Cut-outs come from scripts/make-stages.py. */
export function CutoutPortrait({ name, className = '' }: { name: string; className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 ${className}`}>
      <div className="absolute right-[4%] bottom-[6%] aspect-square w-[min(78vw,34rem)] rounded-full bg-brand md:right-[8%] md:bottom-[10%] md:w-[min(40vw,36rem)]" />
      <img
        src={`/img/cutouts/${name}.webp`}
        alt=""
        className="absolute right-[2%] bottom-0 h-[min(62svh,40rem)] w-auto object-contain object-bottom md:right-[6%] md:h-[min(86svh,52rem)]"
      />
    </div>
  )
}
