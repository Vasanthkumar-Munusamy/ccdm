"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_BASE_URL, clearCacheKeys, sortQAsAscending } from "@/config/api";
import RichTextEditor from "@/components/RichTextEditor";

type ChristianQA = {
  id: number;
  question: string;
  answer: string;
};

export default function ChristiansQuestionsManager() {
  const router = useRouter();
  const [qas, setQas] = useState<ChristianQA[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isAuth, setIsAuth] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      router.push("/admin/login");
    } else {
      setIsAuth(true);
      fetchQAs();
    }
  }, [router]);

  const fetchQAs = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/christian-qa`);
      if (res.ok) {
        const data = await res.json();
        setQas(sortQAsAscending(data || []));
      }
    } catch (err) {
      console.error("Failed to fetch Christian's Questions", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const url = editingId
      ? `${API_BASE_URL}/api/christian-qa/${editingId}`
      : `${API_BASE_URL}/api/christian-qa`;

    const method = editingId ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, answer })
      });

      if (res.ok) {
        if (editingId) {
          clearCacheKeys("ccdm_cache_christian_qa_list", `ccdm_cache_christian-qa_${editingId}`, "ccdm_cache_search_qas");
        } else {
          clearCacheKeys("ccdm_cache_christian_qa_list", "ccdm_cache_search_qas");
        }
        setQuestion("");
        setAnswer("");
        setEditingId(null);
        fetchQAs();
      } else {
        alert("Failed to save Christian's Question");
      }
    } catch (err) {
      console.error("Failed to save Christian QA", err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (qa: ChristianQA) => {
    setQuestion(qa.question);
    setAnswer(qa.answer);
    setEditingId(qa.id);

    // Scroll to the top of the page so the user can see the form on mobile
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this question?")) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/christian-qa/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        clearCacheKeys("ccdm_cache_christian_qa_list", `ccdm_cache_christian-qa_${id}`, "ccdm_cache_search_qas");
        fetchQAs();
      }
    } catch (err) {
      console.error("Failed to delete Christian QA", err);
    }
  };

  if (!isAuth) return <div className="min-h-screen bg-slate-100 p-8">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      <header className="bg-[#c2185b] text-white p-4 shadow-md flex justify-between items-center">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <Link href="/admin/dashboard" className="text-white hover:text-pink-200 w-fit">← Back</Link>
          <h1 className="text-lg sm:text-xl font-bold">Manage Christian's Questions</h1>
        </div>
      </header>

      <main className="p-4 md:p-8 max-w-6xl mx-auto flex flex-col md:flex-row gap-6 md:gap-8">

        {/* Form Section */}
        <div className="w-full md:w-1/3">
          <div className="bg-white p-4 md:p-6 rounded-lg shadow-md border border-slate-200">
            <h2 className="text-lg md:text-xl font-bold text-slate-800 mb-4">
              {editingId ? "Edit Christian's Question" : "Add New Christian's Question"}
            </h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Question</label>
                <RichTextEditor
                  value={question}
                  onChange={setQuestion}
                  placeholder="Enter question..."
                  minHeight="60px"
                  maxHeight="110px"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-sm font-medium text-slate-700">Answer</label>
                  <div className="flex items-center gap-2">
                    {editingId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setQuestion("");
                          setAnswer("");
                        }}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs sm:text-sm font-semibold py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={loading}
                      className="bg-[#c2185b] hover:bg-[#ad1457] text-white text-xs sm:text-sm font-bold py-1.5 px-3.5 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {editingId ? "Update Question" : "Save"}
                    </button>
                  </div>
                </div>
                <RichTextEditor
                  value={answer}
                  onChange={setAnswer}
                  placeholder="Enter answer..."
                  minHeight="300px"
                  maxHeight="500px"
                />
              </div>
            </form>
          </div>
        </div>

        {/* List Section */}
        <div className="w-full md:w-2/3">
          <div className="bg-white p-4 md:p-6 rounded-lg shadow-md border border-slate-200">
            <h2 className="text-lg md:text-xl font-bold text-slate-800 mb-4">Existing Questions ({qas.length})</h2>

            {qas.length === 0 ? (
              <p className="text-slate-500">No questions found. Add one on the left!</p>
            ) : (
              <div className="flex flex-col gap-4">
                {qas.map(qa => (
                  <div key={qa.id} className="border border-slate-200 rounded p-4 flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="w-full">
                      <div className="font-bold text-slate-800 mb-2 break-words text-sm sm:text-base" dangerouslySetInnerHTML={{ __html: qa.question.replace(/&nbsp;|\u00A0/g, ' ') }} />
                      <div className="text-slate-600 text-xs sm:text-sm line-clamp-2 break-words" dangerouslySetInnerHTML={{ __html: qa.answer.replace(/&nbsp;|\u00A0/g, ' ') }} />
                    </div>
                    <div className="flex gap-2 flex-shrink-0 w-full sm:w-auto justify-end border-t border-slate-100 sm:border-0 pt-3 sm:pt-0">
                      <button
                        onClick={() => handleEdit(qa)}
                        className="bg-blue-100 text-blue-700 hover:bg-blue-200 px-3 py-1 rounded text-sm transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(qa.id)}
                        className="bg-red-100 text-red-700 hover:bg-red-200 px-3 py-1 rounded text-sm transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}
