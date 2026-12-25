export default function Loading() {
  return <div className="wrap grid gap-8 pt-14 lg:grid-cols-[1.08fr_1fr] lg:gap-14" role="status" aria-label="بيحمل"><div className="skeleton aspect-square" /><div><div className="skeleton h-11 w-3/4" /><div className="skeleton mt-5 h-9 w-40" /><div className="skeleton mt-8 h-12 w-full" /><div className="skeleton mt-8 h-40 w-full" /></div></div>;
}
