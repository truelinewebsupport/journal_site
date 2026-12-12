// Shared helpers for showing manuscript revision numbers (Revision 1, 2, 3, ...)

export function revisionLabel(article) {
  const n = article?.revisionNumber || 0;
  return n > 0 ? `Revision ${n}` : "Original";
}

// Files may be stored as absolute (Supabase) URLs or as paths on the API server
export function fileUrl(url) {
  if (!url) return null;
  return url.startsWith("http") ? url : `${process.env.NEXT_PUBLIC_API_URL}/${url}`;
}

// Renders nothing for an original submission unless showOriginal is set
export default function RevisionBadge({ article, showOriginal = false, className = "" }) {
  const n = article?.revisionNumber || 0;
  if (n === 0 && !showOriginal) return null;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        n > 0 ? "bg-violet-100 text-violet-800" : "bg-slate-100 text-slate-600"
      } ${className}`}
    >
      {revisionLabel(article)}
    </span>
  );
}
