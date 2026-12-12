// Shared helpers for the final proofreading step (admin sends points, author answers them)

export const PROOF_FIELD_LABELS = {
  title: "Title",
  abstract: "Abstract",
  keywords: "Keywords",
  authors: "Author details",
  funding: "Funding information",
  manuscript: "Corrected manuscript file",
  other: "Other (reply only)",
};

export const PROOF_FIELDS = Object.keys(PROOF_FIELD_LABELS);

const STATUS_STYLES = {
  awaiting_author: ["bg-sky-100 text-sky-800", "Waiting for author"],
  returned: ["bg-amber-100 text-amber-800", "Returned by author"],
  approved: ["bg-emerald-100 text-emerald-800", "Approved"],
  cancelled: ["bg-slate-100 text-slate-600", "Cancelled"],
};

export const latestProof = (article) =>
  article?.proofs?.length ? article.proofs[article.proofs.length - 1] : null;

export function ProofStatusBadge({ proof, className = "" }) {
  if (!proof) return null;
  const [style, label] = STATUS_STYLES[proof.status] || STATUS_STYLES.cancelled;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${style} ${className}`}>
      {label}
    </span>
  );
}

const authorLine = (a) =>
  [
    `${a.firstName || ""} ${a.lastName || ""}`.trim(),
    a.institution,
    [a.city, a.country].filter(Boolean).join(", "),
    a.orcid && `ORCID ${a.orcid}`,
  ]
    .filter(Boolean)
    .join(" · ");

// Turns a stored before/after value into readable text
export function formatProofValue(field, value) {
  if (value === undefined || value === null || value === "") return "—";
  if (field === "keywords") return Array.isArray(value) ? value.join(", ") : String(value);
  if (field === "authors") return Array.isArray(value) ? value.map((a, i) => `${i + 1}. ${authorLine(a)}`).join("\n") : "—";
  if (field === "funding") {
    if (!value.hasFunding) return "No funding";
    return (value.funders || [])
      .map((f) => (f.grantNumber ? `${f.name} (grant ${f.grantNumber})` : f.name))
      .join("\n") || "Funded (no funders listed)";
  }
  if (field === "manuscript") return "File";
  return String(value);
}

const fileHref = (url) => (!url ? null : url.startsWith("http") ? url : `${process.env.NEXT_PUBLIC_API_URL}/${url}`);

export function ProofChanges({ changes = [] }) {
  if (!changes.length) return <p className="text-xs italic text-slate-500">No changes to the paper&apos;s details.</p>;
  return (
    <div className="space-y-2">
      {changes.map((c, i) => (
        <div key={i} className="rounded-lg border border-slate-200 bg-white p-2 text-xs">
          <div className="font-semibold text-slate-700">{PROOF_FIELD_LABELS[c.field] || c.field}</div>
          {c.field === "manuscript" ? (
            <div className="mt-1 flex flex-wrap gap-3">
              {c.before && <a href={fileHref(c.before)} target="_blank" rel="noopener noreferrer" className="text-slate-500 underline">Previous file</a>}
              {c.after && <a href={fileHref(c.after)} target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-600 underline">Corrected file</a>}
            </div>
          ) : (
            <div className="mt-1 grid gap-2 md:grid-cols-2">
              <div className="whitespace-pre-wrap rounded bg-red-50 p-2 text-red-900 line-through decoration-red-300">{formatProofValue(c.field, c.before)}</div>
              <div className="whitespace-pre-wrap rounded bg-emerald-50 p-2 text-emerald-900">{formatProofValue(c.field, c.after)}</div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// One proof round: points with the author's replies, note, files and recorded changes
export function ProofRound({ proof }) {
  return (
    <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-teal-900">Proof round {proof.number}</span>
        <div className="flex items-center gap-2">
          <ProofStatusBadge proof={proof} />
          {proof.sentAt && <span className="text-xs text-slate-500">sent {new Date(proof.sentAt).toLocaleDateString()}</span>}
        </div>
      </div>
      {proof.message && <p className="whitespace-pre-wrap text-xs text-slate-700"><span className="font-semibold">Message:</span> {proof.message}</p>}
      {proof.proofFileUrl && (
        <a href={fileHref(proof.proofFileUrl)} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-sky-600 underline">
          Proof file
        </a>
      )}
      <ol className="space-y-2">
        {(proof.items || []).map((item, i) => (
          <li key={item._id || i} className="rounded-lg border border-slate-200 bg-white p-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-800">{i + 1}. {PROOF_FIELD_LABELS[item.field] || item.field}</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-500">{item.requestedBy || "editor"}</span>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-slate-700">{item.instruction}</p>
            {item.response && (
              <p className="mt-1 whitespace-pre-wrap rounded bg-slate-50 p-1.5 text-slate-800"><span className="font-semibold">Author:</span> {item.response}</p>
            )}
          </li>
        ))}
      </ol>
      {proof.status !== "awaiting_author" && (
        <>
          {proof.authorNote && <p className="whitespace-pre-wrap text-xs text-slate-700"><span className="font-semibold">Author&apos;s note:</span> {proof.authorNote}</p>}
          <div>
            <div className="mb-1 text-xs font-semibold text-slate-700">Changes made by the author</div>
            <ProofChanges changes={proof.changes} />
          </div>
        </>
      )}
    </div>
  );
}
