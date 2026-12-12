import type { FC } from "react";

interface SkeletonProps {
  className?: string;
  count?: number;
}

const Skeleton: FC<SkeletonProps> = ({ className = "", count = 1 }) => (
  <>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className={`bg-surface-container animate-pulse rounded-xl ${className}`} />
    ))}
  </>
);

export default Skeleton;
