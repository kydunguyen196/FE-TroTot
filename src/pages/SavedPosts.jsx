// src/pages/SavedPosts.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { tenantGetSavedPosts, tenantUnsavePost } from "../api/post";

export default function SavedPosts() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setErr("");
    try {
      const posts = await tenantGetSavedPosts();
      setList(posts || []);
    } catch (e) {
      const msg = e?.body?.message || e?.message || "Không tải được danh sách đã lưu.";
      setErr(msg);
      setList([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleUnsave(postId) {
    if (!window.confirm("Bỏ lưu bài đăng này?")) return;
    try {
      await tenantUnsavePost(postId);
      setList((prev) => prev.filter((p) => p.postId !== postId));
      toast.success("Đã bỏ lưu bài đăng.");
    } catch (e) {
      toast.error(e?.body?.message || e?.message || "Bỏ lưu thất bại.");
    }
  }

  return (
    <main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-5">
      <header className="flex items-center gap-3">
        <button
          onClick={() => nav(-1)}
          className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
        >
          ← Quay lại
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Tin đã lưu
        </h1>
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-14">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
        </div>
      ) : err ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-5">
          {err}
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-600">
          Bạn chưa lưu bài đăng nào.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((p) => (
            <article
              key={p.postId}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow hover:shadow-lg transition"
            >
              {/* ✅ ảnh đầu (giống style post card) */}
              <div className="relative w-full h-48 bg-slate-100">
                {p.thumbnailUrl ? (
                  <img
                    src={p.thumbnailUrl}
                    alt={p.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center text-slate-400">
                    Không có ảnh
                  </div>
                )}

                <button
                  onClick={() => handleUnsave(p.postId)}
                  className="absolute top-2 right-2 bg-white/95 border border-slate-200 rounded-full px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  title="Bỏ lưu"
                >
                  ★ Bỏ lưu
                </button>
              </div>

              <div className="p-4 space-y-2">
                <h3
                  className="font-semibold text-slate-900 line-clamp-2 cursor-pointer hover:text-indigo-700"
                  onClick={() => nav(`/posts/${p.postId}`)}
                >
                  {p.title || "(No title)"}
                </h3>

                {p.price != null && (
                  <div className="text-rose-600 font-bold">
                    {p.price.toLocaleString("vi-VN")} đ/tháng
                  </div>
                )}

                {p.address && (
                  <p className="text-sm text-slate-600 line-clamp-2">
                    {p.address}
                  </p>
                )}

                {p.descriptionSnippet && (
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {p.descriptionSnippet}
                  </p>
                )}

                <button
                  onClick={() => nav(`/posts/${p.postId}`)}
                  className="mt-2 w-full px-3 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                >
                  Xem chi tiết
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
