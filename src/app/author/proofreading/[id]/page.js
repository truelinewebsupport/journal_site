"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import AuthorHeader from "@/components/author/AuthorHeader";
import { fileUrl } from "@/components/RevisionBadge";
import { PROOF_FIELD_LABELS, ProofRound, ProofStatusBadge, latestProof, formatProofValue } from "@/components/Proofreading";

const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500";

const AUTHOR_FIELDS = [
  ["firstName", "First name"],
  ["lastName", "Last name"],
  ["institution", "Institution"],
  ["city", "City"],
  ["country", "Country"],
  ["orcid", "ORCID"],
];

function LockedValue({ label, field, value }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">Locked</span>
      </div>
      <p className="mt-1 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
        {formatProofValue(field, value)}
      </p>
    </div>
  );
}

function EditableHeading({ label }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-slate-800">{label}</span>
      <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">Editable: requested by the editor</span>
    </div>
  );
}

function ProofForm({ article, proof, onReturned }) {
  const allowed = new Set(proof.items.map((i) => i.field));
  const [responses, setResponses] = useState(() => Object.fromEntries(proof.items.map((i) => [i._id, ""])));
  const [title, setTitle] = useState(article.title || "");
  const [abstract, setAbstract] = useState(article.abstract || "");
  const [keywords, setKeywords] = useState((article.keywords || []).join(", "));
  const [authors, setAuthors] = useState(() =>
    (article.authors || []).map((a) => Object.fromEntries(AUTHOR_FIELDS.map(([k]) => [k, a[k] || ""])))
  );
  const [hasFunding, setHasFunding] = useState(!!article.hasFunding);
  const [funders, setFunders] = useState(() =>
    (article.funders || []).map((f) => ({ name: f.name || "", grantNumber: f.grantNumber || "" }))
  );
  const [manuscript, setManuscript] = useState(null);
  const [authorNote, setAuthorNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const setAuthorField = (idx, key, value) =>
    setAuthors((list) => list.map((a, i) => (i === idx ? { ...a, [key]: value } : a)));
  const setFunder = (idx, key, value) =>
    setFunders((list) => list.map((f, i) => (i === idx ? { ...f, [key]: value } : f)));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const missing = proof.items.findIndex((i) => !responses[i._id]?.trim());
    if (missing !== -1) return setError(`Please reply to point ${missing + 1}.`);
    if (allowed.has("manuscript") && !manuscript) return setError("Please upload the corrected manuscript file.");

    // Send only the parts the editor asked about; the server refuses anything else
    const changes = {};
    if (allowed.has("title")) changes.title = title;
    if (allowed.has("abstract")) changes.abstract = abstract;
    if (allowed.has("keywords")) changes.keywords = keywords.split(",").map((k) => k.trim()).filter(Boolean);
    if (allowed.has("authors")) changes.authors = authors;
    if (allowed.has("funding")) {
      changes.funding = { hasFunding, funders: hasFunding ? funders.filter((f) => f.name.trim()) : [] };
    }

    if (!confirm("Return your proof corrections to the editor? You will not be able to edit them after sending.")) return;

    const formData = new FormData();
    formData.append("responses", JSON.stringify(responses));
    formData.append("changes", JSON.stringify(changes));
    formData.append("authorNote", authorNote);
    if (manuscript) formData.append("manuscript", manuscript);

    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/articles/${article._id}/proof`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to return the proof");
      onReturned(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-xl border-2 border-teal-200 bg-teal-50/40 p-5">
        <h2 className="text-lg font-bold text-slate-900">Points to check</h2>
        <p className="mt-1 text-sm text-slate-600">Reply to every point. Explain what you corrected, or why no change is needed.</p>
        <ol className="mt-4 space-y-4">
          {proof.items.map((item, idx) => (
            <li key={item._id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">{idx + 1}. {PROOF_FIELD_LABELS[item.field]}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
                  Requested by {item.requestedBy === "reviewer" ? "reviewer" : "editor"}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{item.instruction}</p>
              <label className="mt-3 block text-xs font-medium text-slate-600">
                Your reply <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                value={responses[item._id]}
                onChange={(e) => setResponses((r) => ({ ...r, [item._id]: e.target.value }))}
                className={inputClass}
                maxLength={2000}
              />
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Paper details</h2>
          <p className="mt-1 text-sm text-slate-600">
            Only the parts named in the points above can be changed. Everything else is locked.
          </p>
        </div>

        {allowed.has("title") ? (
          <div>
            <EditableHeading label="Title" />
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} maxLength={500} required />
          </div>
        ) : (
          <LockedValue label="Title" field="title" value={article.title} />
        )}

        {allowed.has("abstract") ? (
          <div>
            <EditableHeading label="Abstract" />
            <textarea rows={8} value={abstract} onChange={(e) => setAbstract(e.target.value)} className={inputClass} maxLength={10000} required />
          </div>
        ) : (
          <LockedValue label="Abstract" field="abstract" value={article.abstract} />
        )}

        {allowed.has("keywords") ? (
          <div>
            <EditableHeading label="Keywords (comma separated)" />
            <input type="text" value={keywords} onChange={(e) => setKeywords(e.target.value)} className={inputClass} />
          </div>
        ) : (
          <LockedValue label="Keywords" field="keywords" value={article.keywords} />
        )}

        {allowed.has("authors") ? (
          <div>
            <EditableHeading label="Author details" />
            <p className="mt-1 text-xs text-slate-500">
              Names, affiliations and ORCID iDs can be corrected. Authors cannot be added, removed or reordered, and email addresses stay the same.
            </p>
            <div className="mt-3 space-y-3">
              {authors.map((a, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-semibold text-slate-600">
                    Author {idx + 1}{article.authors[idx]?.email ? ` · ${article.authors[idx].email}` : ""}
                  </div>
                  <div className="mt-2 grid gap-2 md:grid-cols-3">
                    {AUTHOR_FIELDS.map(([key, label]) => (
                      <label key={key} className="text-xs text-slate-600">
                        {label}
                        <input
                          type="text"
                          value={a[key]}
                          onChange={(e) => setAuthorField(idx, key, e.target.value)}
                          className={inputClass}
                          required={key === "firstName" || key === "lastName"}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <LockedValue label="Authors" field="authors" value={article.authors} />
        )}

        {allowed.has("funding") ? (
          <div>
            <EditableHeading label="Funding information" />
            <label className="mt-2 flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={hasFunding} onChange={(e) => setHasFunding(e.target.checked)} />
              This research received funding
            </label>
            {hasFunding && (
              <div className="mt-2 space-y-2">
                {funders.map((f, idx) => (
                  <div key={idx} className="flex flex-wrap items-end gap-2">
                    <label className="flex-1 text-xs text-slate-600">
                      Funder
                      <input type="text" value={f.name} onChange={(e) => setFunder(idx, "name", e.target.value)} className={inputClass} />
                    </label>
                    <label className="flex-1 text-xs text-slate-600">
                      Grant number
                      <input type="text" value={f.grantNumber} onChange={(e) => setFunder(idx, "grantNumber", e.target.value)} className={inputClass} />
                    </label>
                    <button
                      type="button"
                      onClick={() => setFunders((list) => list.filter((_, i) => i !== idx))}
                      className="mb-1 text-xs text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setFunders((list) => [...list, { name: "", grantNumber: "" }])}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  + Add funder
                </button>
              </div>
            )}
          </div>
        ) : (
          <LockedValue label="Funding" field="funding" value={{ hasFunding: article.hasFunding, funders: article.funders }} />
        )}

        {allowed.has("manuscript") ? (
          <div>
            <EditableHeading label="Corrected manuscript file" />
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setManuscript(e.target.files?.[0] || null)}
              className="mt-2 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-teal-500"
            />
            <p className="mt-1 text-xs text-slate-500">PDF, DOC or DOCX, up to 50 MB.</p>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-700">Manuscript file</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">Locked</span>
            </div>
            {article.manuscriptUrl && (
              <a href={fileUrl(article.manuscriptUrl)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-sky-600 hover:underline">
                View current manuscript
              </a>
            )}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <label className="block text-sm font-medium text-slate-700">Note to the editor (optional)</label>
        <textarea rows={3} value={authorNote} onChange={(e) => setAuthorNote(e.target.value)} className={inputClass} maxLength={5000} />
      </section>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-500 disabled:opacity-60"
        >
          {submitting ? "Sending…" : "Return corrections to the editor"}
        </button>
      </div>
    </form>
  );
}

function ProofreadingContent() {
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [justReturned, setJustReturned] = useState(false);
  const [user, setUser] = useState(null);
  const router = useRouter();
  const { id } = useParams();

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem("user")));
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/articles/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (!res.ok) throw new Error("Failed to load the paper");
        setArticle(await res.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
  }, [id, router]);

  if (loading) return <div className="flex h-screen items-center justify-center text-slate-500">Loading proof...</div>;
  if (error) return <div className="p-8 text-center text-red-600">Error: {error}</div>;
  if (!article) return <div className="p-8 text-center text-slate-500">Paper not found</div>;

  const proof = latestProof(article);
  const open = article.status === "proofreading" && proof?.status === "awaiting_author";
  const pastRounds = (article.proofs || []).filter((p) => p !== proof || !open).reverse();

  return (
    <div className="min-h-screen bg-slate-50">
      <AuthorHeader user={user} />
      <main className="mx-auto max-w-4xl space-y-6 p-6 md:p-8">
        <Link href="/author" className="text-sm text-slate-500 hover:text-slate-700">
          ← Back to Dashboard
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-xs font-mono text-slate-500">{article.manuscriptId}</div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Final proofreading</h1>
          <p className="mt-1 text-sm text-slate-700">{article.title}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            {proof && <span className="font-semibold text-slate-700">Proof round {proof.number}</span>}
            <ProofStatusBadge proof={proof} />
            {open && proof.dueDate && (
              <span className="text-slate-500">Please reply by {new Date(proof.dueDate).toLocaleDateString()}</span>
            )}
          </div>
          {open && proof.message && (
            <p className="mt-4 whitespace-pre-wrap rounded-lg border border-teal-100 bg-teal-50 p-3 text-sm text-teal-900">{proof.message}</p>
          )}
          {open && proof.proofFileUrl && (
            <a
              href={fileUrl(proof.proofFileUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-sky-700 hover:bg-slate-50"
            >
              Open the proof (typeset version)
            </a>
          )}
        </div>

        {justReturned && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            Your corrections were sent. The editorial office has been notified and will finalise the paper for publication.
          </div>
        )}

        {open ? (
          <ProofForm
            article={article}
            proof={proof}
            onReturned={(updated) => {
              setArticle(updated);
              setJustReturned(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        ) : (
          !justReturned && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
              {proof
                ? "There is no proof waiting for you right now. Your earlier proofreading rounds are listed below."
                : "No proofreading has been requested for this paper."}
            </div>
          )
        )}

        {pastRounds.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">Proofreading history</h2>
            {pastRounds.map((p) => <ProofRound key={p.number} proof={p} />)}
          </div>
        )}
      </main>
    </div>
  );
}

export default function ProofreadingPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProofreadingContent />
    </Suspense>
  );
}
