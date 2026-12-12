import Link from 'next/link';
import RevisionBadge from '@/components/RevisionBadge';

export default function SubmissionsTable({ articles }) {
  if (!articles || articles.length === 0) {
      return (
          <div className="p-8 text-center bg-white rounded-lg border border-slate-200 text-slate-500">
              No submissions found for this category.
          </div>
      )
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-emerald-600 uppercase tracking-wider w-16">
                ID <span className="text-slate-400">⇅</span>
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                Submissions
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-emerald-600 uppercase tracking-wider w-40">
                Stage
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-emerald-600 uppercase tracking-wider w-40">
                Editorial Activity
              </th>
              <th scope="col" className="px-6 py-3 text-right text-xs font-semibold text-emerald-600 uppercase tracking-wider w-24">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {articles.map((article) => (
              <tr key={article._id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 font-mono">
                  {article.manuscriptId || article._id.slice(-4)}
                  <div className="mt-1">
                    <RevisionBadge article={article} />
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-9000">
                          {(() => {
                            const firstAuthor = article.authors?.[0];
                            if (!firstAuthor) return 'Unknown Author';
                            // Handle both old string format and new object format
                            if (typeof firstAuthor === 'string') return firstAuthor;
                            return `${firstAuthor.firstName || ''} ${firstAuthor.lastName || ''}`.trim() || 'Unknown Author';
                          })()} {article.authors?.length > 1 ? 'et al.' : ''} —
                      </span>
                      <span className="text-sm font-semibold text-slate-800">
                          {article.title}
                      </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                   <div className="flex items-center gap-2">
                       <span className={`h-2.5 w-2.5 rounded-full ${
                           article.status === 'published' ? 'bg-green-500' :
                           article.status === 'rejected' ? 'bg-red-500' :
                           article.status === 'revision_required' ? 'bg-amber-500' :
                           article.status === 'proofreading' ? 'bg-teal-500' :
                           'bg-purple-500'
                       }`}></span>
                        <span className="text-sm text-slate-700 capitalize">
                            {article.status.replace('_', ' ')}
                        </span>
                   </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                  {/* Placeholder for activity */}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {article.status === 'revision_required' ? (
                    <Link href={`/author/submission/${article._id}`} className="rounded-md bg-violet-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-500">
                      Submit Revision {(article.revisionNumber || 0) + 1}
                    </Link>
                  ) : article.status === 'proofreading' && article.proofs?.[article.proofs.length - 1]?.status === 'awaiting_author' ? (
                    <Link href={`/author/proofreading/${article._id}`} className="rounded-md bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500">
                      Complete Proofreading
                    </Link>
                  ) : (
                    <Link href={`/author/submission/${article._id}`} className="text-emerald-600 hover:text-emerald-800 hover:underline">
                      View
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 text-sm text-slate-500">
          Showing 1 to {articles.length} of {articles.length}
      </div>
    </div>
  );
}
