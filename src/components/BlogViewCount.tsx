import { Eye } from "lucide-react";

export default function BlogViewCount({ count }: { count?: number | null }) {
  if (count == null) return null;

  return (
    <span className="inline-flex items-center gap-1">
      <Eye size={14} aria-hidden="true" />
      {count.toLocaleString()} {count === 1 ? "viewer" : "viewers"}
    </span>
  );
}
