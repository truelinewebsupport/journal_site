"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useParams } from "next/navigation";
import AuthorHeader from "@/components/author/AuthorHeader";
import Link from "next/link";
import RevisionBadge, { fileUrl, revisionLabel } from "@/components/RevisionBadge";
import { latestProof } from "@/components/Proofreading";

const authorName = (author) =>
  typeof author === "string"
    ? author
    : `${author.firstName || ""} ${author.lastName || ""}`.trim() || "Unnamed author";

function FileLink({ url, label }) {
  if (!url) return <span className="text-sm text-slate-400 italic">No file uploaded</span>;
  return (
    <a
      href={fileUrl(url)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 text-sm text-sky-600 hover:text-sky-800 font-medium"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
      </svg>
      {label}
    </a>
  );
}

// Read-only author list: author details cannot be changed during a revision
function LockedAuthors({ authors, revisionMode }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Authors</h3>
        {revisionMode && (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3">
              <path fillRule="evenodd" d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z" clipRule="evenodd" />
            </svg>
            Locked
          </span>
        )}
      </div>
      {revisionMode && (
        <p className="mt-1 text-xs text-slate-500">
          Author details cannot be changed during a revision. Contact the editorial office if a correction is needed.
        </p>
      )}
      <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50">
        {(authors || []).length === 0 && <li className="p-3 text-sm text-slate-400 italic">No authors listed</li>}
        {(authors || []).map((author, idx) => (
          <li key={idx} className="p-3 text-sm">
            <div className="font-medium text-slate-800">
              {authorName(author)}
              {author.isCorresponding && (
                <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">Corresponding</span>
              )}
            </div>
            {typeof author !== "string" && (
              <div className="text-xs text-slate-500">
                {[author.email, author.institution, author.country].filter(Boolean).join(" · ")}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function RevisionForm({ article, onSubmitted }) {
  const nextNumber = (article.revisionNumber || 0) + 1;
  const [title, setTitle] = useState(article.title || "");
  const [abstract, setAbstract] = useState(article.abstract || "");
  const [keywords, setKeywords] = useState((article.keywords || []).join(", "));
  const [manuscript, setManuscript] = useState(null);
  const [responseLetter, setResponseLetter] = useState(null);
  const [responseText, setResponseText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!manuscript) return setError("Please upload the revised manuscript.");
    if (!responseText.trim() && !responseLetter) {
      return setError("Please respond to the reviewers' comments (type a response or upload a response letter).");
    }
    if (!confirm(`Submit Revision ${nextNumber}? You will not be able to edit it after submitting.`)) return;

    const formData = new FormData();
    formData.append("manuscript", manuscript);
    if (responseLetter) formData.append("responseLetter", responseLetter);
    formData.append("responseText", responseText);
    formData.append("title", title);
    formData.append("abstract", abstract);
    formData.append("keywords", JSON.stringify(keywords.split(",").map((k) => k.trim()).filter(Boolean)));

    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/articles/${article._id}/revise`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to submit revision");
      onSubmitted(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border-2 border-violet-200 bg-violet-50/40 p-5">
      <div>
        <h3 className="text-lg font-bold text-slate-900">Submit Revision {nextNumber}</h3>
        <p className="mt-1 text-sm text-slate-600">
          Upload your revised manuscript and explain how you addressed the comments above.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Title</label>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Abstract</label>
        <textarea rows={6} value={abstract} onChange={(e) => setAbstract(e.target.value)} className={inputClass} required />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Keywords (comma separated)</label>
        <input type="text" value={keywords} onChange={(e) => setKeywords(e.target.value)} className={inputClass} />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">
          Revised manuscript <span className="text-red-500">*</span>
        </label>
        <input
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => setManuscript(e.target.files?.[0] || null)}
          className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-violet-500"
        />
        <p className="mt-1 text-xs text-slate-500">PDF, DOC or DOCX. Highlighting your changes helps the reviewers.</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">
          Response to reviewers <span className="text-red-500">*</span>
        </label>
        <textarea
          rows={6}
          value={responseText}
          onChange={(e) => setResponseText(e.target.value)}
          placeholder="Address each comment point by point…"
          className={inputClass}
        />
        <div className="mt-2 text-xs text-slate-500">Or attach a response letter (optional if you typed a response):</div>
        <input
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => setResponseLetter(e.target.files?.[0] || null)}
          className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-50"
        />
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-violet-500 disabled:opacity-60"
        >
          {submitting ? "Submitting…" : `Submit Revision ${nextNumber}`}
        </button>
      </div>
    </form>
  );
}

function RevisionHistory({ article }) {
  const revisions = article.revisions || [];
  if (revisions.length === 0) return null;

  return (
    <div>
      <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Revision History</h3>
      <ol className="mt-3 space-y-3">
        <li className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">Original submission</span>
            <span className="text-xs text-slate-500">{new Date(article.createdAt).toLocaleDateString()}</span>
          </div>
          <div className="mt-2">
            <FileLink url={article.originalManuscriptUrl} label="Original manuscript" />
          </div>
        </li>
        {revisions.map((rev) => (
          <li key={rev.number} className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-violet-800">Revision {rev.number}</span>
              <span className="text-xs text-slate-500">{new Date(rev.submittedAt).toLocaleDateString()}</span>
            </div>
            {rev.editorComments && (
              <div className="mt-2 text-xs text-slate-600">
                <span className="font-semibold">Requested changes:</span> {rev.editorComments}
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-4">
              <FileLink url={rev.manuscriptUrl} label="Revised manuscript" />
              {rev.responseLetterUrl && <FileLink url={rev.responseLetterUrl} label="Response letter" />}
            </div>
            {rev.responseText && (
              <details className="mt-2">
                <summary className="cursor-pointer text-xs font-semibold text-slate-600">Response to reviewers</summary>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{rev.responseText}</p>
              </details>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function SubmissionDetailsContent() {
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [justSubmitted, setJustSubmitted] = useState(false);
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
        if (!res.ok) throw new Error("Failed to fetch article details");
        setArticle(await res.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
  }, [id, router]);

  if (loading) return <div className="flex h-screen items-center justify-center text-slate-500">Loading details...</div>;
  if (error) return <div className="p-8 text-center text-red-600">Error: {error}</div>;
  if (!article) return <div className="p-8 text-center text-slate-500">Article not found</div>;

  const awaitingRevision = article.status === "revision_required";

  return (
    <div className="min-h-screen bg-slate-50">
      <AuthorHeader user={user} />
      <main className="mx-auto max-w-4xl p-6 md:p-8">
        <button onClick={() => router.back()} className="mb-4 text-sm text-slate-500 hover:text-slate-700">
          ← Back to Dashboard
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <div className="text-xs font-mono text-slate-500">{article.manuscriptId}</div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{article.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                  article.status === "published" ? "bg-green-100 text-green-800" :
                  article.status === "rejected" ? "bg-red-100 text-red-800" :
                  awaitingRevision ? "bg-orange-100 text-orange-800" :
                  article.status === "proofreading" ? "bg-teal-100 text-teal-800" :
                  "bg-blue-100 text-blue-800"
                }`}
              >
                {article.status.replace("_", " ")}
              </span>
              <RevisionBadge article={article} showOriginal />
              <span className="text-sm text-slate-500">
                Submitted on {new Date(article.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>

          {justSubmitted && (
            <div className="bg-emerald-50 px-6 py-4 border-b border-emerald-100 text-sm text-emerald-800">
              {revisionLabel(article)} submitted successfully. The editorial office has been notified.
            </div>
          )}

          {article.proofs?.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-teal-100 bg-teal-50 px-6 py-4">
              <p className="text-sm text-teal-900">
                {article.status === "proofreading" && latestProof(article)?.status === "awaiting_author"
                  ? "Your paper is ready for final proofreading. Please check the editor's points before it is published."
                  : "Final proofreading for this paper."}
              </p>
              <Link
                href={`/author/proofreading/${article._id}`}
                className="rounded-md bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500"
              >
                {article.status === "proofreading" && latestProof(article)?.status === "awaiting_author" ? "Complete Proofreading" : "View proofreading"}
              </Link>
            </div>
          )}

          {awaitingRevision && article.reviewerComments && (
            <div className="bg-orange-50 px-6 py-4 border-b border-orange-100">
              <h3 className="text-sm font-bold text-orange-800 uppercase tracking-wide mb-2">Revision Instructions</h3>
              <p className="text-sm text-orange-900 bg-white p-3 rounded-md border border-orange-200 shadow-sm whitespace-pre-wrap">
                {article.reviewerComments}
              </p>
            </div>
          )}

          <div className="p-6 space-y-6">
            {awaitingRevision && (
              <RevisionForm
                article={article}
                onSubmitted={(updated) => {
                  setArticle(updated);
                  setJustSubmitted(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            )}

            <LockedAuthors authors={article.authors} revisionMode={awaitingRevision} />

            {!awaitingRevision && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Abstract</h3>
                <p className="mt-2 text-slate-700 leading-relaxed text-sm">{article.abstract}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50">
                <h4 className="font-semibold text-slate-800 text-sm mb-2">
                  Manuscript {article.revisionNumber > 0 && <span className="font-normal text-slate-500">(latest: {revisionLabel(article)})</span>}
                </h4>
                <FileLink url={article.manuscriptUrl} label="View Manuscript" />
              </div>
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50">
                <h4 className="font-semibold text-slate-800 text-sm mb-2">Cover Letter / CV</h4>
                <FileLink url={article.coverLetterUrl} label="View Document" />
              </div>
            </div>

            <RevisionHistory article={article} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function SubmissionDetailsPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SubmissionDetailsContent />
    </Suspense>
  );
}
