// src/pages/PostDetail.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  getPostDetail,
  tenantGetSavedPosts,
  tenantSavePost,
  tenantUnsavePost,
} from "../api/post";

import {
  publicGetRoomFeedbacks,
  tenantCreateFeedback,
  tenantUpdateFeedback,
  tenantDeleteFeedback,
  landlordGetRoomFeedbacks,
  adminGetAllFeedbacks,
} from "../api/feedback";

/* ================== helpers ================== */
function getAuthInfo() {
  try {
    return JSON.parse(localStorage.getItem("auth") || "{}");
  } catch {
    return {};
  }
}

function pickNumber(...vals) {
  for (const v of vals) {
    const n = Number(v);
    if (!Number.isNaN(n) && n > 0) return n;
  }
  return NaN;
}

function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function isVideo(url) {
  if (!url) return false;
  const clean = url.split("?")[0];
  return /\.(mp4|webm|ogg|mov|avi|mkv)$/i.test(clean);
}

export default function PostDetail() {
  const { postId } = useParams();
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);
  const [post, setPost] = useState(null);
  const [err, setErr] = useState("");

  const [roomIndex, setRoomIndex] = useState(0);
  const [mediaIndex, setMediaIndex] = useState(0);

  // feedback
  const [feedbacks, setFeedbacks] = useState([]);
  const [fbLoading, setFbLoading] = useState(false);
  const [fbErr, setFbErr] = useState("");

  const [editingFb, setEditingFb] = useState(null);
  const [fbRate, setFbRate] = useState(5);
  const [fbContent, setFbContent] = useState("");

  // saved post (tenant)
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // menu 3 chấm
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuRef = useRef(null);

  // ✅ đọc auth siêu fallback
  const auth = getAuthInfo();
  const me = auth.user ?? auth.me ?? auth.account ?? auth ?? {};

  const roleId = pickNumber(
    me.roleId, me.RoleId, me.roleID, me.RoleID,
    auth.roleId, auth.RoleId
  );

  const accountId = pickNumber(
    me.accountId, me.AccountId, me.accountID, me.AccountID,
    auth.accountId, auth.AccountId, auth.accountID, auth.AccountID
  );

  const isAdmin = roleId === 1;
  const isTenant = roleId === 2;
  const isLandlord = roleId === 3;

  /* ================== load post ================== */
  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const idNum = Number(postId);
        if (!idNum) throw new Error("postId không hợp lệ");

        const data = await getPostDetail(idNum);
        setPost(data);
        setRoomIndex(0);
        setMediaIndex(0);
      } catch (e) {
        const msg = e?.body?.message || e?.message || "Không tải được bài đăng.";
        setErr(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    })();
  }, [postId]);

  const rooms = post?.rooms || [];
  const currentRoom = rooms[roomIndex] || null;

  const media =
    (currentRoom?.images?.length ? currentRoom.images : post?.images) || [];
  const currentMedia = media[mediaIndex] || null;

  const roomDescription = stripHtml(currentRoom?.description || "");

  /* ================== load saved status (tenant only) ================== */
  useEffect(() => {
    if (!post || !isTenant) {
      setSaved(false);
      return;
    }
    (async () => {
      try {
        const list = await tenantGetSavedPosts();
        const existed = (list || []).some((p) => p.postId === post.postId);
        setSaved(existed);
      } catch {
        setSaved(false);
      }
    })();
  }, [post, isTenant]);

  async function toggleSave() {
    if (!isTenant || !post) {
      toast.info("Vui lòng đăng nhập Tenant để lưu bài.");
      return;
    }
    if (saving) return;

    setSaving(true);
    const next = !saved;
    setSaved(next);

    try {
      if (next) {
        await tenantSavePost(post.postId);
        toast.success("Đã lưu bài đăng.");
      } else {
        await tenantUnsavePost(post.postId);
        toast.success("Đã bỏ lưu bài đăng.");
      }
    } catch (e) {
      setSaved(!next);
      toast.error(e?.body?.message || e?.message || "Thao tác thất bại.");
    } finally {
      setSaving(false);
    }
  }

  /* ================== load feedbacks ================== */
  useEffect(() => {
    if (!post) return;
    loadFeedbacks(post);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post, isAdmin, isLandlord, isTenant]);

  async function loadFeedbacks(p) {
    const roomIds = (p.rooms || []).map((r) => r.roomId);
    if (!roomIds.length) {
      setFeedbacks([]);
      return;
    }

    setFbLoading(true);
    setFbErr("");
    try {
      let list = [];

      if (isAdmin) {
        list = await adminGetAllFeedbacks();
        list = list.filter((f) => roomIds.includes(f.roomId));
      } else if (isLandlord) {
        list = await landlordGetRoomFeedbacks();
        list = list.filter((f) => roomIds.includes(f.roomId));
      } else {
        const results = await Promise.all(
          roomIds.map((rid) => publicGetRoomFeedbacks(rid))
        );
        list = results.flat();
      }

      const map = new Map();
      for (const f of list) map.set(f.feedbackId, f);
      setFeedbacks(Array.from(map.values()));
    } catch (e) {
      const msg = e?.body?.message || e?.message || "Không tải được phản hồi.";
      setFbErr(msg);
      setFeedbacks([]);
    } finally {
      setFbLoading(false);
    }
  }

  /* ================== close menu when click outside ================== */
  useEffect(() => {
    function onDocClick(e) {
      if (!openMenuId) return;
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [openMenuId]);

  /* ================== media + room switch ================== */
  const changeRoom = (idx) => {
    setRoomIndex(idx);
    setMediaIndex(0);
    cancelEditFeedback();
    setOpenMenuId(null);
  };

  const prevMedia = () => {
    if (!media.length) return;
    setMediaIndex((i) => (i - 1 + media.length) % media.length);
  };
  const nextMedia = () => {
    if (!media.length) return;
    setMediaIndex((i) => (i + 1) % media.length);
  };

  /* ================== map (read-only) ================== */
  const mapQuery = useMemo(() => {
    if (!currentRoom) return "";
    return (
      currentRoom.propertyPlusCode ||
      `${currentRoom.propertyName || ""} ${currentRoom.propertyStreet || ""}`.trim()
    );
  }, [currentRoom]);

  const googleMapLink = mapQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        mapQuery
      )}`
    : "";
  const embedSrc = mapQuery
    ? `https://www.google.com/maps?q=${encodeURIComponent(
        mapQuery
      )}&output=embed`
    : "";

  /* ================== render states ================== */
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-4 sm:p-6 overflow-x-hidden">
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
        </div>
      </div>
    );
  }

  if (err || !post) {
    return (
      <div className="max-w-7xl mx-auto p-4 sm:p-6 overflow-x-hidden">
        <button onClick={() => nav(-1)} className={btnBack}>
          <span className="text-lg">←</span>
          <span>Quay lại</span>
        </button>
        <div className="mt-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-5">
          {err || "Không tìm thấy bài đăng."}
        </div>
      </div>
    );
  }

  return (
    <main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 overflow-x-hidden">
      {/* ===== Header ===== */}
      <header className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-3 min-w-0">
          <button onClick={() => nav(-1)} className={btnBack}>
            <span className="text-lg">←</span>
            <span>Quay lại</span>
          </button>

          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 break-words">
              {post.title || "Chi tiết bài đăng"}
            </h1>
            <div className="mt-1 text-sm text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
              <span>Post #{post.postId}</span>
              {post.createAt && <span>• {post.createAt}</span>}
            </div>
          </div>
        </div>

        {isTenant && (
          <button
            onClick={toggleSave}
            disabled={saving}
            className={`shrink-0 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all flex items-center gap-2 ${
              saved
                ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            } ${saving ? "opacity-60 cursor-not-allowed" : ""}`}
          >
            <span className="text-lg">{saved ? "★" : "☆"}</span>
            {saved ? "Đã lưu" : "Lưu bài viết"}
          </button>
        )}
      </header>

      {/* ===== Media slider ===== */}
      <section className={card}>
        <div className="relative rounded-2xl bg-slate-900 overflow-hidden w-full">
          {currentMedia ? (
            isVideo(currentMedia.imageUrl) ? (
              <video
                controls
                className="w-full h-[260px] sm:h-[420px] md:h-[480px] object-contain bg-black"
                src={currentMedia.imageUrl}
              />
            ) : (
              <img
                src={currentMedia.imageUrl}
                alt=""
                className="w-full h-[260px] sm:h-[420px] md:h-[480px] object-contain bg-black"
                loading="lazy"
              />
            )
          ) : (
            <div className="w-full h-[260px] sm:h-[420px] md:h-[480px] grid place-items-center text-slate-400 bg-slate-900">
              Không có ảnh/video
            </div>
          )}

          {media.length > 1 && (
            <>
              <button onClick={prevMedia} className={navBtnLeft} aria-label="Prev">
                ‹
              </button>
              <button onClick={nextMedia} className={navBtnRight} aria-label="Next">
                ›
              </button>
              <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2 py-1 rounded-lg">
                {mediaIndex + 1}/{media.length}
              </div>
            </>
          )}
        </div>
      </section>

      {/* ===== Info + Rooms ===== */}
      <section className={card + " p-4 sm:p-6 space-y-4"}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-500">Giá:</span>
          <span className="text-xl font-bold text-rose-600">
            {currentRoom?.price != null
              ? `${currentRoom.price.toLocaleString("vi-VN")} đ/tháng`
              : "—"}
          </span>
        </div>

        <div>
          <p className="text-xs uppercase text-slate-400 mb-2">Danh sách phòng</p>
          <div className="flex flex-wrap gap-2">
            {rooms.map((r, idx) => (
              <button
                key={r.roomId}
                onClick={() => changeRoom(idx)}
                className={`px-4 py-2 rounded-2xl border text-sm font-medium transition ${
                  idx === roomIndex
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {r.roomName || `Phòng ${idx + 1}`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs uppercase text-slate-400 mb-1">Mô tả phòng</p>
          {roomDescription ? (
            <p className="text-sm text-slate-700 whitespace-pre-line break-words">
              {roomDescription}
            </p>
          ) : (
            <p className="text-sm text-slate-500">Không có mô tả.</p>
          )}
        </div>
      </section>

      {/* ===== Map ===== */}
      {mapQuery && (
        <section className={card + " p-4 sm:p-6 space-y-3"}>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Xem trên bản đồ</h2>
            <a href={googleMapLink} target="_blank" rel="noreferrer" className={linkPrimary}>
              Mở Google Maps →
            </a>
          </div>

          <div className="w-full h-[240px] sm:h-[300px] rounded-xl overflow-hidden border border-slate-200">
            <iframe
              title="google-map"
              src={embedSrc}
              className="w-full h-full"
              loading="lazy"
            />
          </div>
        </section>
      )}

      {/* ===== Feedbacks ===== */}
      <section className={card + " p-4 sm:p-6 space-y-4"}>
        {isTenant && currentRoom && (
          <form
            onSubmit={handleSubmitFeedback}
            className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between flex-wrap gap-3">
              <p className="text-sm font-medium text-slate-700">
                {editingFb ? "Chỉnh sửa phản hồi" : "Viết phản hồi"} —{" "}
                <span className="text-indigo-700">{currentRoom.roomName}</span>
              </p>

              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setFbRate(s)}
                    className="p-0.5"
                  >
                    <svg
                      className="w-5 h-5"
                      viewBox="0 0 20 20"
                      fill={s <= fbRate ? "#f59e0b" : "none"}
                      stroke={s <= fbRate ? "#f59e0b" : "#d1d5db"}
                    >
                      <path d="M9.049.927l1.902 4.344 4.8.35-3.6 3.102 1.1 4.699L9.049 11.8l-4.202 1.622 1.1-4.699-3.6-3.102 4.8-.35L9.049.927z" />
                    </svg>
                  </button>
                ))}
                <span className="text-xs text-slate-500 ml-1">{fbRate}/5</span>
              </div>
            </div>

            <textarea
              rows={3}
              maxLength={1000}
              className={inputBase + " resize-none"}
              placeholder="Chia sẻ trải nghiệm của bạn..."
              value={fbContent}
              onChange={(e) => setFbContent(e.target.value)}
            />

            <div className="flex items-center justify-end gap-2">
              {editingFb && (
                <button type="button" onClick={cancelEditFeedback} className={btnGhost}>
                  Hủy
                </button>
              )}
              <button type="submit" className={btnPrimary}>
                {editingFb ? "Lưu thay đổi" : "Gửi phản hồi"}
              </button>
            </div>
          </form>
        )}

        {fbLoading ? (
          <div className="py-6 text-center text-slate-500">Đang tải phản hồi…</div>
        ) : fbErr ? (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-sm">
            {fbErr}
          </div>
        ) : feedbacks.length === 0 ? (
          <p className="text-sm text-slate-500">Chưa có phản hồi nào.</p>
        ) : (
          <div className="space-y-3">
            {feedbacks.map((fb) => {
              const isMine =
                isTenant &&
                Number(fb.accountId) === Number(accountId);

              const room = rooms.find((r) => r.roomId === fb.roomId);
              const menuOpen = openMenuId === fb.feedbackId;

              return (
                <div
                  key={fb.feedbackId}
                  className="border border-slate-200 rounded-2xl p-3 bg-white relative"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 break-words">
                        {fb.accountName || "Người dùng"}
                      </p>
                      {room && (
                        <p className="text-xs text-slate-500">Phòng: {room.roomName}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <svg
                            key={i}
                            className="w-4 h-4"
                            viewBox="0 0 20 20"
                            fill={i < fb.rate ? "#f59e0b" : "none"}
                            stroke={i < fb.rate ? "#f59e0b" : "#d1d5db"}
                          >
                            <path d="M9.049.927l1.902 4.344 4.8.35-3.6 3.102 1.1 4.699L9.049 11.8l-4.202 1.622 1.1-4.699-3.6-3.102 4.8-.35L9.049.927z" />
                          </svg>
                        ))}
                      </div>

                      {isMine && (
                        <div className="relative" ref={menuRef}>
                          <button
                            type="button"
                            onClick={() => setOpenMenuId(menuOpen ? null : fb.feedbackId)}
                            className="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100"
                            aria-label="menu"
                          >
                            ⋯
                          </button>

                          {menuOpen && (
                            <div className="absolute right-0 mt-1 w-28 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-10">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  startEditFeedback(fb);
                                }}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50"
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  handleDeleteFeedback(fb);
                                }}
                                className="w-full text-left px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                              >
                                Xóa
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 mt-2 whitespace-pre-line break-words">
                    {fb.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );

  /* ================== feedback handlers ================== */
  async function handleSubmitFeedback(e) {
    e.preventDefault();
    if (!isTenant || !currentRoom) {
      toast.info("Bạn cần đăng nhập Tenant để gửi phản hồi.");
      return;
    }

    const rateNum = Number(fbRate);
    const content = fbContent.trim();
    if (!content) return toast.error("Vui lòng nhập nội dung phản hồi.");
    if (rateNum < 1 || rateNum > 5) return toast.error("Số sao không hợp lệ.");

    try {
      if (editingFb) {
        await tenantUpdateFeedback(editingFb.feedbackId, {
          rate: rateNum,
          description: content,
        });
        toast.success("Cập nhật phản hồi thành công.");
      } else {
        await tenantCreateFeedback({
          roomId: currentRoom.roomId,
          rate: rateNum,
          description: content,
        });
        toast.success("Gửi phản hồi thành công.");
      }

      cancelEditFeedback();
      await loadFeedbacks(post);
    } catch (e2) {
      toast.error(e2?.body?.message || e2?.message || "Thao tác thất bại.");
    }
  }

  function startEditFeedback(fb) {
    setEditingFb(fb);
    setFbRate(fb.rate || 5);
    setFbContent(fb.description || "");
  }

  function cancelEditFeedback() {
    setEditingFb(null);
    setFbRate(5);
    setFbContent("");
  }

  async function handleDeleteFeedback(fb) {
    if (!window.confirm("Bạn chắc chắn muốn xoá phản hồi này?")) return;
    try {
      await tenantDeleteFeedback(fb.feedbackId);
      toast.success("Xoá thành công.");
      await loadFeedbacks(post);
    } catch (e2) {
      toast.error(e2?.body?.message || e2?.message || "Xoá thất bại.");
    }
  }
}

/* ================== style helpers ================== */
const card =
  "bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden";

const inputBase =
  "w-full border border-slate-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-sm";

const btnPrimary =
  "px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 text-white text-sm font-semibold shadow-md hover:from-indigo-700 hover:to-sky-700 hover:shadow-lg transition-all disabled:opacity-60";

const btnGhost =
  "px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-all";

const btnBack =
  "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border-2 border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 hover:border-indigo-300 hover:text-indigo-700 shadow-sm transition-all";

const linkPrimary =
  "text-sm font-medium text-indigo-700 hover:text-indigo-900 hover:underline transition";

const navBtnLeft =
  "absolute left-3 top-1/2 -translate-y-1/2 bg-black/60 text-white w-9 h-9 grid place-items-center rounded-xl hover:bg-black transition";
const navBtnRight =
  "absolute right-3 top-1/2 -translate-y-1/2 bg-black/60 text-white w-9 h-9 grid place-items-center rounded-xl hover:bg-black transition";
