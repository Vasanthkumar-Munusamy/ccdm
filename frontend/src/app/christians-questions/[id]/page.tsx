"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  API_BASE_URL,
  fastFetch,
  fetchWithRetry,
  readCache,
  writeCache,
  clearCacheKeys,
  prefetchDetail,
  sortQAsAscending,
} from "@/config/api";
import { useAdmin } from "@/context/AdminContext";
import RichTextEditor from "@/components/RichTextEditor";
import ShareButton from "@/components/ShareButton";

type ChristianQA = {
  id: number;
  question: string;
  answer: string;
};

type Comment = {
  id: number;
  author_name: string;
  content: string;
  created_at: string;
};

export default function ChristiansQuestionAnswer() {
  const { id } = useParams();
  const router = useRouter();
  const { isAdmin } = useAdmin();
  const [qa, setQa] = useState<ChristianQA | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [slowLoad, setSlowLoad] = useState(false);
  const [errorType, setErrorType] = useState<"none" | "not_found" | "server_waking">("none");
  const [nextQa, setNextQa] = useState<ChristianQA | null>(null);

  // Admin inline edit states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editQuestion, setEditQuestion] = useState("");
  const [editAnswer, setEditAnswer] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const [newCommentName, setNewCommentName] = useState("");
  const [newCommentContent, setNewCommentContent] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [isReturningUser, setIsReturningUser] = useState(false);

  const [myCommentIds, setMyCommentIds] = useState<number[]>([]);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentContent, setEditingCommentContent] = useState("");

  const fetchQAData = async () => {
    if (!id) return;
    const cacheKey = `ccdm_cache_christian-qa_${id}`;
    const cachedQa = readCache<ChristianQA>(cacheKey);
    const hasCached = !!(cachedQa && cachedQa.answer);

    if (hasCached) {
      setQa(cachedQa);
      setLoading(false);
    } else {
      setLoading(true);
    }

    setSlowLoad(false);
    setErrorType("none");

    const slowTimer = hasCached ? null : setTimeout(() => setSlowLoad(true), 3000);

    try {
      // Load the main Q&A via Edge CDN (or live uncached in Admin mode)
      const qaRes = await fastFetch(`christian-qa/${id}`, isAdmin);

      if (qaRes.ok) {
        const qaData = await qaRes.json();
        setQa(qaData);
        writeCache(cacheKey, qaData);
        setLoading(false);
        if (slowTimer) clearTimeout(slowTimer);

        // Load comments and lightweight summary list for Next Question in parallel
        Promise.all([
          fetchWithRetry(`${API_BASE_URL}/api/christian-qa/${id}/comments`, undefined, 2, 1000).catch(() => null),
          fastFetch("christian-qa?summary=true", isAdmin).catch(() => null),
        ]).then(async ([commentsRes, allQasRes]) => {
          if (commentsRes && commentsRes.ok) {
            const commentsData = await commentsRes.json();
            setComments(commentsData || []);
          }
          if (allQasRes && allQasRes.ok) {
            const rawQas: ChristianQA[] = await allQasRes.json();
            const allQas = sortQAsAscending(rawQas || []);
            const currentIndex = allQas.findIndex((q) => q.id.toString() === id);
            if (currentIndex !== -1 && currentIndex < allQas.length - 1) {
              const next = allQas[currentIndex + 1];
              setNextQa(next);
              prefetchDetail("christian-qa", next.id);
            }
          }
        });
      } else if (!hasCached && qaRes.status === 404) {
        setErrorType("not_found");
        setLoading(false);
        if (slowTimer) clearTimeout(slowTimer);
      } else if (!hasCached) {
        setErrorType("server_waking");
        setLoading(false);
        if (slowTimer) clearTimeout(slowTimer);
      }
    } catch (err) {
      console.error("Failed to fetch Christian QA data", err);
      if (!hasCached) {
        setErrorType("server_waking");
        setLoading(false);
      }
      if (slowTimer) clearTimeout(slowTimer);
    }
  };

  useEffect(() => {
    if (!id) return;
    window.scrollTo(0, 0);
    fetchQAData();

    // Check for saved commenter name in localStorage
    const savedName = localStorage.getItem("christianQACommenterName");
    if (savedName) {
      setNewCommentName(savedName);
      setIsReturningUser(true);
    }

    // Check for owned comments
    const savedCommentIds = localStorage.getItem("christianQAMyCommentIds");
    if (savedCommentIds) {
      try {
        setMyCommentIds(JSON.parse(savedCommentIds));
      } catch (e) {
        console.error("Failed to parse myCommentIds");
      }
    }
  }, [id]);

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentName.trim() || !newCommentContent.trim()) return;

    setCommentSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/christian-qa/${id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author_name: newCommentName,
          content: newCommentContent
        })
      });

      if (res.ok) {
        const newComment = await res.json();
        setComments([newComment, ...comments]);
        setNewCommentContent("");

        localStorage.setItem("christianQACommenterName", newCommentName);
        setIsReturningUser(true);

        const newIds = [...myCommentIds, newComment.id];
        setMyCommentIds(newIds);
        localStorage.setItem("christianQAMyCommentIds", JSON.stringify(newIds));
      } else {
        alert("Failed to submit comment. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred while submitting the comment.");
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleEditSubmit = async (commentId: number) => {
    if (!editingCommentContent.trim()) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/christian-qa/${id}/comments/${commentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editingCommentContent })
      });
      if (res.ok) {
        const updatedComment = await res.json();
        setComments(comments.map(c => c.id === commentId ? updatedComment : c));
        setEditingCommentId(null);
        setEditingCommentContent("");
      } else {
        alert("Failed to update comment.");
      }
    } catch (err) {
      console.error(err);
      alert("Error updating comment.");
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/christian-qa/${id}/comments/${commentId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setComments(comments.filter(c => c.id !== commentId));
        const newIds = myCommentIds.filter(myId => myId !== commentId);
        setMyCommentIds(newIds);
        localStorage.setItem("christianQAMyCommentIds", JSON.stringify(newIds));
      } else {
        alert("Failed to delete comment.");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting comment.");
    }
  };

  const handleOpenEdit = () => {
    if (qa) {
      setEditQuestion(qa.question);
      setEditAnswer(qa.answer);
      setIsEditModalOpen(true);
    }
  };

  const handleUpdateQA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editQuestion.trim() || !editAnswer.trim()) return;
    setIsUpdating(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/christian-qa/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: editQuestion.trim(), answer: editAnswer.trim() }),
      });
      if (res.ok) {
        const updated = { ...qa!, question: editQuestion.trim(), answer: editAnswer.trim() };
        setQa(updated);
        writeCache(`ccdm_cache_christian-qa_${id}`, updated);
        clearCacheKeys("ccdm_cache_christian_qa_list", "ccdm_cache_search_qas");
        setIsEditModalOpen(false);
      } else {
        alert("Failed to update question.");
      }
    } catch (e) {
      alert("Error updating question.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteQA = async () => {
    if (!confirm("Are you sure you want to delete this question?")) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/christian-qa/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        clearCacheKeys("ccdm_cache_christian_qa_list", `ccdm_cache_christian-qa_${id}`, "ccdm_cache_search_qas");
        router.push("/christians-questions");
      } else {
        alert("Failed to delete question.");
      }
    } catch (e) {
      alert("Error deleting question.");
    }
  };

  return (
    <div className="min-h-screen bg-pink-50 font-sans">

      <main className="max-w-4xl mx-auto py-12 px-4">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link href="/christians-questions" className="text-[#c2185b] hover:text-[#ad1457] font-medium flex items-center gap-1">
            <span>←</span> Back to Questions
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {qa && <ShareButton title={qa.question} />}

            {/* Admin Edit/Delete Bar */}
            {isAdmin && qa && (
              <>
                <button
                  onClick={handleOpenEdit}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-1.5 px-3 rounded-lg shadow-sm flex items-center gap-1 cursor-pointer"
                >
                  <span>✏️</span>
                  <span>Edit Question & Answer</span>
                </button>
                <button
                  onClick={handleDeleteQA}
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold py-1.5 px-3 rounded-lg shadow-sm flex items-center gap-1 cursor-pointer"
                >
                  <span>🗑️</span>
                  <span>Delete</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="bg-white p-8 rounded-lg shadow-md border-t-4 border-[#c2185b]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <div className="w-8 h-8 border-4 border-pink-200 border-t-[#c2185b] rounded-full animate-spin" />
              <p className="text-slate-700 font-medium">Loading answer...</p>
              {slowLoad && (
                <p className="text-xs sm:text-sm text-amber-700 bg-amber-50 border border-amber-200 px-4 py-2 rounded-lg max-w-md">
                  Waking up the server after inactivity — this first load can take up to 50 seconds. Please stay on this page, it will open automatically!
                </p>
              )}
            </div>
          ) : errorType === "server_waking" ? (
            <div className="text-center py-10">
              <h2 className="text-xl sm:text-2xl font-bold text-amber-700 mb-2">Server is Still Waking Up</h2>
              <p className="text-slate-600 mb-6 max-w-md mx-auto">
                The server was asleep due to inactivity and is taking a moment to start. Please tap Retry below.
              </p>
              <button
                type="button"
                onClick={() => fetchQAData()}
                className="bg-[#c2185b] text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-[#ad1457] shadow-sm cursor-pointer"
              >
                Retry Loading Question
              </button>
            </div>
          ) : errorType === "not_found" || !qa ? (
            <div className="text-center py-10">
              <h2 className="text-2xl font-bold text-red-600 mb-2">Question Not Found</h2>
              <p className="text-slate-600 mb-6">The question you are looking for does not exist or has been removed.</p>
              <Link href="/christians-questions" className="bg-[#c2185b] text-white px-6 py-2 rounded font-medium hover:bg-[#ad1457]">
                Return to Questions List
              </Link>
            </div>
          ) : (
            <div>
              <h1
                className="text-lg md:text-2xl font-bold text-slate-800 mb-4 md:mb-6 pb-4 border-b border-slate-200 leading-relaxed break-words"
                dangerouslySetInnerHTML={{ __html: qa.question.replace(/&nbsp;|\u00A0/g, ' ') }}
              />
              <div
                className="text-slate-700 leading-relaxed text-sm md:text-lg break-words [&>p:not(:last-child)]:mb-3"
                dangerouslySetInnerHTML={{ __html: qa.answer.replace(/&nbsp;|\u00A0/g, ' ') }}
              />

              {/* Share bar at end of answer */}
              <div className="mt-8 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-medium text-slate-500">
                  Share this question & answer with others:
                </span>
                <ShareButton title={qa.question} />
              </div>

              {nextQa && (
                <div className="mt-10 border-t border-pink-100 pt-6">
                  <Link
                    href={`/christians-questions/${nextQa.id}`}
                    className="flex flex-col sm:items-end sm:text-right group"
                  >
                    <span className="text-sm font-semibold text-slate-500 mb-1 group-hover:text-[#c2185b] transition-colors">Next Question →</span>
                    <span
                      className="text-lg font-medium text-[#c2185b] group-hover:text-[#ad1457] group-hover:underline transition-colors break-words"
                      dangerouslySetInnerHTML={{ __html: nextQa.question.replace(/&nbsp;|\u00A0/g, ' ') }}
                    />
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Comments Section */}
        {!loading && errorType === "none" && qa && (
          <div className="mt-8 bg-white p-8 rounded-lg shadow-md">
            <h2 className="text-xl font-bold text-slate-800 mb-6 border-b border-slate-200 pb-2">Comments</h2>

            {/* Post Comment Form */}
            <form onSubmit={handleCommentSubmit} className="mb-8 bg-slate-50 p-4 rounded-md border border-slate-200">
              <h3 className="font-semibold text-slate-700 mb-3">Leave a comment</h3>

              {isReturningUser ? (
                <div className="mb-4 flex items-center justify-between bg-white p-3 border border-slate-200 rounded">
                  <span className="text-slate-700">
                    Commenting as <strong className="text-slate-900">{newCommentName}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsReturningUser(false);
                      setNewCommentName("");
                      localStorage.removeItem("christianQACommenterName");
                    }}
                    className="text-xs text-blue-600 hover:text-blue-800 underline"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="mb-3">
                  <input
                    type="text"
                    placeholder="Your Name"
                    className="w-full border border-slate-300 rounded p-2 focus:outline-none focus:border-[#c2185b] text-slate-900"
                    value={newCommentName}
                    onChange={(e) => setNewCommentName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="mb-3">
                <textarea
                  placeholder="Share your thoughts..."
                  rows={3}
                  className="w-full border border-slate-300 rounded p-2 focus:outline-none focus:border-[#c2185b] text-slate-900"
                  value={newCommentContent}
                  onChange={(e) => setNewCommentContent(e.target.value)}
                  required
                ></textarea>
              </div>
              <button
                type="submit"
                disabled={commentSubmitting}
                className="bg-[#c2185b] hover:bg-[#ad1457] text-white font-medium py-2 px-6 rounded transition-colors disabled:opacity-50"
              >
                {commentSubmitting ? "Posting..." : "Post Comment"}
              </button>
            </form>

            {/* Comments List */}
            <div className="space-y-4">
              {comments.length === 0 ? (
                <p className="text-slate-500 italic">No comments yet. Be the first to share your thoughts!</p>
              ) : (
                comments.map(comment => {
                  const isOwner = myCommentIds.includes(comment.id);
                  const isEditing = editingCommentId === comment.id;

                  return (
                    <div key={comment.id} className="border-b border-slate-100 pb-4">
                      <div className="flex justify-between items-baseline mb-1">
                        <span className="font-bold text-slate-800">{comment.author_name}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500">
                            {new Date(comment.created_at).toLocaleDateString()}
                          </span>
                          {isOwner && !isEditing && (
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setEditingCommentId(comment.id);
                                  setEditingCommentContent(comment.content);
                                }}
                                className="text-xs text-blue-600 hover:text-blue-800"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteComment(comment.id)}
                                className="text-xs text-red-600 hover:text-red-800"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="mt-2">
                          <textarea
                            className="w-full border border-slate-300 rounded p-2 focus:outline-none focus:border-[#c2185b] text-slate-900 mb-2"
                            rows={3}
                            value={editingCommentContent}
                            onChange={(e) => setEditingCommentContent(e.target.value)}
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEditSubmit(comment.id)}
                              className="bg-[#c2185b] hover:bg-[#ad1457] text-white text-sm px-4 py-1 rounded transition-colors"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => {
                                setEditingCommentId(null);
                                setEditingCommentContent("");
                              }}
                              className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-sm px-4 py-1 rounded transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-slate-600 whitespace-pre-wrap">{comment.content}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </main>
      {/* Admin Inline Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden border border-pink-200 my-4">
            <div className="bg-gradient-to-r from-[#c2185b] to-[#ad1457] text-white p-4 px-6 flex justify-between items-center">
              <h2 className="font-bold text-lg">Edit Question & Answer</h2>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-pink-100 hover:text-white p-1 rounded-full hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateQA} className="p-6 flex flex-col gap-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Question *
                </label>
                <RichTextEditor
                  value={editQuestion}
                  onChange={setEditQuestion}
                  placeholder="Enter question..."
                  minHeight="60px"
                  maxHeight="110px"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Answer *
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditModalOpen(false)}
                      className="py-1.5 px-3 text-xs sm:text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isUpdating}
                      className="py-1.5 px-3.5 text-xs sm:text-sm font-bold text-white bg-[#c2185b] hover:bg-[#ad1457] rounded-lg transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      {isUpdating ? "Saving..." : "Update Question"}
                    </button>
                  </div>
                </div>
                <RichTextEditor
                  value={editAnswer}
                  onChange={setEditAnswer}
                  placeholder="Enter full answer explanation..."
                  minHeight="300px"
                  maxHeight="500px"
                />
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
