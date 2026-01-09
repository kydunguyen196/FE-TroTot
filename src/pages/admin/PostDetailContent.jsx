// src/pages/admin/PostDetailContent.jsx
import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  adminGetPostDetail,
  adminAcceptOrRejectPost,
  adminHideOrShowPost,
} from "../../api/post";

export default function PostDetailContent() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");

  const [roomIndex, setRoomIndex] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);

  const [changingStatus, setChangingStatus] = useState(false);
  const [togglingHidden, setTogglingHidden] = useState(false);

  useEffect(() => {
    async function loadDetail() {
      setLoading(true);
      setError("");
      try {
        const data = await adminGetPostDetail(postId);
        setPost(data);
        setRoomIndex(0);
        setImageIndex(0);
      } catch (e) {
        const msg =
          e?.body?.message ||
          e?.message ||
          "Không tải được chi tiết bài đăng.";
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    }
    loadDetail();
  }, [postId]);

  const rooms = post?.rooms ?? [];
  const currentRoom = rooms[roomIndex] || null;
  const images = currentRoom?.images ?? [];
  const currentImage = images[imageIndex] || null;

  const isVideo = (url) => {
    if (!url) return false;
    const clean = url.split("?")[0];
    return /\.(mp4|webm|ogg)$/i.test(clean);
  };

  function changeRoom(idx) {
    setRoomIndex(idx);
    setImageIndex(0);
  }
  function prevImage() {
    if (!images.length) return;
    setImageIndex((prev) => (prev - 1 + images.length) % images.length);
  }
  function nextImage() {
    if (!images.length) return;
    setImageIndex((prev) => (prev + 1) % images.length);
  }

  const statusInfo = (s) => {
    switch (s) {
      case 0:
        return {
          text: "Pending",
          cls: "bg-amber-100 text-amber-700 border-amber-200",
        };
      case 1:
        return {
          text: "Accepted",
          cls: "bg-emerald-100 text-emerald-700 border-emerald-200",
        };
      case 2:
        return {
          text: "Rejected",
          cls: "bg-rose-100 text-rose-700 border-rose-200",
        };
      default:
        return {
          text: String(s ?? ""),
          cls: "bg-slate-100 text-slate-700 border-slate-200",
        };
    }
  };

  async function handleChangeStatus(newStatus) {
    if (!post) return;
    if (post.status === newStatus) {
      toast.info("Trạng thái bài đăng đã ở trạng thái này rồi.");
      return;
    }

    let rejectedReason = null;
    if (newStatus === 2) {
      rejectedReason = window.prompt("Nhập lý do từ chối (tuỳ chọn):", "");
      // BE hiện chưa bắt buộc reason, nên có thể để trống
    }

    setChangingStatus(true);
    try {
      await adminAcceptOrRejectPost(post.postId, newStatus, rejectedReason);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              status: newStatus,
              rejectedReason: newStatus === 2 ? rejectedReason || prev.rejectedReason : "",
            }
          : prev
      );
      toast.success(`Cập nhật trạng thái: ${statusInfo(newStatus).text}`);
    } catch (e) {
      const msg =
        e?.body?.message || e?.message || "Cập nhật trạng thái thất bại.";
      toast.error(msg);
    } finally {
      setChangingStatus(false);
    }
  }

  async function handleToggleHidden() {
    if (!post) return;
    const targetHidden = !post.isHidden;

    setTogglingHidden(true);
    try {
      await adminHideOrShowPost(post.postId, targetHidden);
      setPost((prev) => (prev ? { ...prev, isHidden: targetHidden } : prev));
      toast.success(targetHidden ? "Đã ẩn bài đăng." : "Đã hiển thị lại bài đăng.");
    } catch (e) {
      const msg =
        e?.body?.message || e?.message || "Cập nhật ẩn/hiện bài đăng thất bại.";
      toast.error(msg);
    } finally {
      setTogglingHidden(false);
    }
  }

  const st = statusInfo(post?.status);

  const landlord = post?.landlord;
  const landlordAccountId =
    landlord?.accountId ?? landlord?.accountID ?? landlord?.AccountId ?? "";

  const priceText = useMemo(() => {
    if (currentRoom?.price == null) return "—";
    return `${Number(currentRoom.price).toLocaleString("vi-VN")} đ/tháng`;
  }, [currentRoom?.price]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-5xl mx-auto p-4 sm:p-6">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 text-sm text-indigo-600 hover:underline"
        >
          ← Quay lại
        </button>
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-rose-700">
          {error || "Không tìm thấy bài đăng."}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* ===== Header ===== */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <button
            onClick={() => navigate(-1)}
            className="shrink-0 p-2 rounded-full border border-slate-200 hover:bg-slate-50"
            aria-label="Back"
          >
            <BackIcon />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 break-words">
              {post.title || "Chi tiết bài đăng"}
            </h1>

            <div className="flex flex-wrap items-center gap-2 mt-2 text-sm">
              <span className="text-slate-500">
                Mã bài đăng: <b>#{post.postId}</b>
              </span>

              <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${st.cls}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
                {st.text}
              </span>

              <span
                className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  post.isHidden
                    ? "bg-slate-800 text-slate-50 border-slate-900"
                    : "bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                {post.isHidden ? "Đang bị ẩn" : "Đang hiển thị"}
              </span>
            </div>
          </div>
        </div>

        {/* actions desktop inline */}
        <div className="hidden sm:flex flex-wrap gap-2 pt-2">
          <ActionButtons
            post={post}
            changingStatus={changingStatus}
            togglingHidden={togglingHidden}
            onAccept={() => handleChangeStatus(1)}
            onReject={() => handleChangeStatus(2)}
            onToggleHidden={handleToggleHidden}
          />
        </div>
      </div>

      {/* ===== Body ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* LEFT: Gallery */}
        <div className="lg:col-span-2 space-y-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4">
            <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center">
              {currentImage ? (
                isVideo(currentImage.imageUrl) ? (
                  <video controls className="w-full h-full object-cover">
                    <source src={currentImage.imageUrl} />
                    Trình duyệt của bạn không hỗ trợ video.
                  </video>
                ) : (
                  <img
                    src={currentImage.imageUrl}
                    alt={currentRoom?.roomName || ""}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                )
              ) : (
                <span className="text-slate-400 text-sm">
                  Không có ảnh/video cho phòng này
                </span>
              )}

              {images.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 border border-slate-200 shadow hover:bg-white"
                    aria-label="Previous image"
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 border border-slate-200 shadow hover:bg-white"
                    aria-label="Next image"
                  >
                    <ChevronRight />
                  </button>
                </>
              )}
            </div>

            {images.length > 0 && (
              <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {images.map((img, idx) => {
                  const video = isVideo(img.imageUrl);
                  const active = idx === imageIndex;
                  return (
                    <button
                      key={img.imageId || idx}
                      onClick={() => setImageIndex(idx)}
                      className={`shrink-0 w-16 h-16 rounded-lg overflow-hidden border ${
                        active
                          ? "border-indigo-500 ring-2 ring-indigo-300"
                          : "border-slate-200"
                      }`}
                      aria-label={`Image ${idx + 1}`}
                    >
                      <div className="relative w-full h-full">
                        {video ? (
                          <video
                            src={img.imageUrl}
                            className="w-full h-full object-cover"
                            muted
                            loop
                            playsInline
                          />
                        ) : (
                          <img
                            src={img.imageUrl}
                            alt=""
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        )}
                        {video && (
                          <div className="absolute inset-0 grid place-items-center bg-black/30">
                            <PlayIcon />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4">
            <p className="text-xs uppercase text-slate-400 mb-2">
              Phòng trong bài đăng
            </p>
            {rooms.length === 0 ? (
              <p className="text-xs text-slate-500">Không có phòng.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {rooms.map((r, idx) => {
                  const active = idx === roomIndex;
                  return (
                    <button
                      key={r.roomId || idx}
                      onClick={() => changeRoom(idx)}
                      className={`px-3 py-2 rounded-xl border text-sm ${
                        active
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="break-words">
                        {r.roomName || `Phòng ${idx + 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Details */}
        <div className="lg:col-span-3 space-y-4">
          <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-slate-500">Giá phòng:</span>
              <span className="text-xl font-bold text-rose-600">{priceText}</span>
              {currentRoom?.area && (
                <span className="text-sm text-slate-500">• {currentRoom.area} m²</span>
              )}
            </div>

            <div>
              <p className="text-sm font-medium text-slate-700 mb-1">Mô tả</p>
              <p className="text-sm text-slate-600 whitespace-pre-line break-words">
                {post.descriptionPlain || "Không có mô tả."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-500">
              <MetaItem label="PublishDate" value={post.publishDate} />
              <MetaItem label="ExpireDate" value={post.expireDate} />
              <MetaItem label="Created" value={post.createAt} />
              <MetaItem label="Updated" value={post.updateAt} />

              {post.rejectedReason && (
                <div className="sm:col-span-2 pt-2">
                  <span className="font-medium text-rose-600">Lý do từ chối: </span>
                  <span className="text-rose-700 break-words">{post.rejectedReason}</span>
                </div>
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
            <div>
              <p className="text-xs uppercase text-slate-400">Địa chỉ</p>
              <p className="mt-1 text-sm text-slate-700 break-words">
                {currentRoom
                  ? `${currentRoom.propertyName || ""} - ${currentRoom.propertyStreet || ""}`
                  : "—"}
              </p>
            </div>

            <div>
              <p className="text-xs uppercase text-slate-400 mb-2">Tiện nghi phòng</p>
              {currentRoom?.amenities?.length ? (
                <div className="flex flex-wrap gap-2">
                  {currentRoom.amenities.map((a) => (
                    <span
                      key={a.amenityId}
                      className="px-3 py-1 text-xs rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100"
                    >
                      {a.amenityName}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Phòng này chưa cấu hình tiện nghi.
                </p>
              )}
            </div>
          </section>

          {landlord && (
            <section className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs uppercase text-slate-400">Thông tin chủ trọ</p>
                <p className="text-sm font-medium text-slate-800 mt-1 break-words">
                  {landlord.name || "Chủ trọ"}
                </p>
                <p className="text-xs text-slate-500 mt-1 break-words">
                  Email: {landlord.email || "—"}
                </p>
                <p className="text-xs text-slate-500 break-words">
                  SĐT: {landlord.phoneNumber || "—"}
                </p>
              </div>

              <div className="text-xs text-slate-500 space-y-1">
                <div>
                  AccountId:{" "}
                  <span className="font-mono font-semibold text-slate-800">
                    #{landlordAccountId}
                  </span>
                </div>
                <div>Dùng thông tin này để liên hệ khi cần trao đổi về bài đăng.</div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* ===== Mobile action bar (sticky) ===== */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 p-3">
        <div className="max-w-6xl mx-auto flex gap-2">
          <ActionButtons
            post={post}
            changingStatus={changingStatus}
            togglingHidden={togglingHidden}
            onAccept={() => handleChangeStatus(1)}
            onReject={() => handleChangeStatus(2)}
            onToggleHidden={handleToggleHidden}
            mobile
          />
        </div>
      </div>

      <div className="sm:hidden h-16" />
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}

function ActionButtons({
  post,
  changingStatus,
  togglingHidden,
  onAccept,
  onReject,
  onToggleHidden,
  mobile,
}) {
  return (
    <>
      <button
        type="button"
        onClick={onAccept}
        disabled={changingStatus}
        className={`px-3 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow disabled:opacity-60 ${
          mobile ? "flex-1" : ""
        }`}
      >
        {changingStatus && post.status !== 1 ? "Đang cập nhật..." : "Duyệt"}
      </button>

      <button
        type="button"
        onClick={onReject}
        disabled={changingStatus}
        className={`px-3 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 shadow disabled:opacity-60 ${
          mobile ? "flex-1" : ""
        }`}
      >
        {changingStatus && post.status !== 2 ? "Đang cập nhật..." : "Từ chối"}
      </button>

      <button
        type="button"
        onClick={onToggleHidden}
        disabled={togglingHidden}
        className={`px-3 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60 ${
          mobile ? "flex-1" : ""
        }`}
      >
        {togglingHidden
          ? "Đang cập nhật..."
          : post.isHidden
          ? "Hiện bài"
          : "Ẩn bài"}
      </button>
    </>
  );
}

function MetaItem({ label, value }) {
  return (
    <div className="flex items-center gap-1">
      <span className="font-medium text-slate-600">{label}:</span>
      <span className="break-words">{value || "—"}</span>
    </div>
  );
}

function BackIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  );
}
function ChevronLeft() {
  return (
    <svg className="w-4 h-4 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg className="w-4 h-4 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
