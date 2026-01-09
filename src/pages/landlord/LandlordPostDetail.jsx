// src/pages/landlord/LandlordPostDetail.jsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { getMyPostDetail, updatePost } from "../../api/post";
import { getMyProperties } from "../../api/property";
import { listRoomsByProperty } from "../../api/room";

// WYSIWYG (giống LandlordPosts)
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

// Helper: bỏ HTML để validate length khi edit
function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export default function LandlordPostDetail() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");

  const [roomIndex, setRoomIndex] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);

  // ==== Edit modal state ====
  const [showEditModal, setShowEditModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "", // HTML từ WYSIWYG
  });

  const [properties, setProperties] = useState([]);
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [roomsAll, setRoomsAll] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [selectedRoomIds, setSelectedRoomIds] = useState([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getMyPostDetail(postId);

        // ✅ normalize descriptionHtml
        const descriptionHtml =
          data?.descriptionHtml ??
          data?.DescriptionHtml ??
          data?.description ??
          data?.Description ??
          "";

        setPost({ ...data, descriptionHtml });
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
    load();
  }, [postId]);

  const rooms = post?.rooms ?? [];
  const currentRoom = rooms[roomIndex] || null;
  const images = currentRoom?.images ?? [];
  const currentImage = images[imageIndex] || null;

  // ==== LOCATION ====
  const fullAddress = currentRoom
    ? `${currentRoom.propertyName || ""} ${currentRoom.propertyStreet || ""}`.trim()
    : "";

  const displayLocation =
    (currentRoom?.propertyPlusCode &&
      currentRoom.propertyPlusCode.trim()) ||
    fullAddress ||
    "—";

  const mapSrc =
    displayLocation !== "—"
      ? `https://www.google.com/maps?q=${encodeURIComponent(
          displayLocation
        )}&hl=vi&z=16&output=embed`
      : null;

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

  const isVideo = (url) => {
    if (!url) return false;
    const clean = url.split("?")[0];
    return /\.(mp4|webm|ogg)$/i.test(clean);
  };

  async function loadPropertiesForModal(currentPost) {
    try {
      setLoadingProperties(true);
      const res = await getMyProperties({ page: 1, pageSize: 50 });
      const data = Array.isArray(res) ? res : res?.data || [];
      setProperties(data);

      const firstRoom = currentPost?.rooms?.[0];
      if (firstRoom) {
        const pid = Number(firstRoom.propertyId);
        setSelectedPropertyId(String(pid));
        await loadRoomsForProperty(pid, currentPost);
      }
    } catch (e) {
      const msg = e?.message || "Không tải được danh sách nhà trọ.";
      toast.error(msg);
    } finally {
      setLoadingProperties(false);
    }
  }

  async function loadRoomsForProperty(propertyId, currentPost = null) {
    const pid = Number(propertyId);
    if (!pid) {
      setRoomsAll([]);
      setSelectedRoomIds([]);
      return;
    }
    try {
      setLoadingRooms(true);
      const res = await listRoomsByProperty(pid);

      // ✅ normalize về array (giống LandlordPosts)
      const data = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.rooms)
        ? res.rooms
        : [];

      setRoomsAll(data);

      if (currentPost) {
        const roomIds = (currentPost.rooms || [])
          .filter((r) => Number(r.propertyId) === pid)
          .map((r) => Number(r.roomId));
        setSelectedRoomIds(roomIds);
      }
    } catch (e) {
      const msg =
        e?.status === 403
          ? "Bạn không có quyền xem phòng của nhà trọ này."
          : e?.message || "Không tải được danh sách phòng.";
      toast.error(msg);
      setRoomsAll([]);
      setSelectedRoomIds([]);
    } finally {
      setLoadingRooms(false);
    }
  }

  function toggleRoom(roomId) {
    const rid = Number(roomId);
    setSelectedRoomIds((prev) =>
      prev.includes(rid) ? prev.filter((id) => id !== rid) : [...prev, rid]
    );
  }

  function openEditModal() {
    if (!post) return;

    // chỉ cho edit khi Pending
    if (post.status !== 0) {
      toast.warning("Chỉ có thể chỉnh sửa bài đăng đang Pending (Status = 0).");
      return;
    }

    setFormError("");

    setForm({
      title: post.title || "",
      description: post.descriptionHtml || "",
    });

    setSelectedPropertyId("");
    setSelectedRoomIds([]);
    setRoomsAll([]);

    setShowEditModal(true);
    loadPropertiesForModal(post);
  }

  function closeEditModal() {
    if (saving) return;
    setShowEditModal(false);
    setFormError("");
  }

  async function handleSubmitEdit(e) {
    e.preventDefault();
    if (!post) return;

    const errors = [];
    const title = form.title.trim();
    const descriptionHtml = form.description || "";
    const descriptionPlain = stripHtml(descriptionHtml);

    if (!title) {
      errors.push("Tiêu đề là bắt buộc.");
    } else if (title.length < 3) {
      errors.push("Tiêu đề phải có ít nhất 3 ký tự.");
    }

    if (!descriptionPlain) {
      errors.push("Mô tả là bắt buộc.");
    } else if (descriptionPlain.length > 2000) {
      errors.push("Mô tả không được vượt quá 2000 ký tự.");
    }

    if (selectedRoomIds.length === 0) {
      errors.push("Phải chọn ít nhất một phòng cho bài đăng.");
    }

    if (errors.length > 0) {
      const msg = errors.join("\n");
      setFormError(msg);
      toast.error(errors[0]);
      return;
    }

    const dto = {
      postId: post.postId,
      title,
      description: descriptionHtml, // ✅ HTML
      roomIds: selectedRoomIds.map((id) => Number(id)),
      publishDate: null,
      expireDate: null,
    };

    setSaving(true);
    try {
      const updated = await updatePost(post.postId, dto);

      const descriptionHtmlUpdated =
        updated?.descriptionHtml ??
        updated?.description ??
        descriptionHtml;

      setPost({ ...updated, descriptionHtml: descriptionHtmlUpdated });

      toast.success("Cập nhật bài đăng thành công.");
      setShowEditModal(false);
      setRoomIndex(0);
      setImageIndex(0);
    } catch (e) {
      const msg =
        e?.body?.message || e?.message || "Cập nhật bài đăng thất bại.";
      setFormError(String(msg));
      toast.error(String(msg));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-5xl mx-auto p-6">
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

  const statusBadge = (() => {
    if (post.status === 0)
      return "bg-amber-100 text-amber-700 border-amber-200";
    if (post.status === 1)
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    if (post.status === 2)
      return "bg-rose-100 text-rose-700 border-rose-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  })();

  const statusText =
    post.status === 0
      ? "Pending"
      : post.status === 1
      ? "Accepted"
      : post.status === 2
      ? "Rejected"
      : String(post.status);

  const canEdit = post.status === 0;

  return (
    <>
      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Back + Edit */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-full border border-slate-200 hover:bg-slate-50"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>

            <div>
              <h1 className="text-2xl font-bold text-slate-900 break-all">
                {post.title || "Chi tiết bài đăng"}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Mã bài đăng: #{post.postId}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${statusBadge}`}
            >
              {statusText}
            </span>

            <button
              type="button"
              onClick={openEditModal}
              disabled={!canEdit}
              title={!canEdit ? "Chỉ bài đăng Pending mới được chỉnh sửa" : ""}
              className={`px-4 py-2 rounded-xl border text-sm font-medium transition-all
                ${
                  canEdit
                    ? "border-slate-300 text-slate-700 hover:bg-slate-50"
                    : "border-slate-200 text-slate-400 bg-slate-50 cursor-not-allowed"
                }`}
            >
              Edit
            </button>
          </div>
        </div>

        {/* ====== TOP: FULL-WIDTH SLIDER ====== */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="w-full aspect-[16/9] bg-slate-100 flex items-center justify-center relative">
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
                />
              )
            ) : (
              <span className="text-slate-400 text-sm">
                Không có ảnh/video cho phòng này
              </span>
            )}

            {!!images.length && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 grid place-items-center rounded-full bg-black/40 text-white hover:bg-black/55"
                >
                  ‹
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 grid place-items-center rounded-full bg-black/40 text-white hover:bg-black/55"
                >
                  ›
                </button>
              </>
            )}
          </div>

          {images.length > 0 && (
            <div className="p-3 sm:p-4 border-t border-slate-200 bg-slate-50">
              <div className="flex gap-2 overflow-x-auto">
                {images.map((img, idx) => {
                  const video = isVideo(img.imageUrl);
                  return (
                    <button
                      key={img.imageId || idx}
                      onClick={() => setImageIndex(idx)}
                      className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border ${
                        idx === imageIndex
                          ? "border-indigo-500 ring-2 ring-indigo-300"
                          : "border-slate-200"
                      }`}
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
                          />
                        )}
                        {video && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <svg
                              className="w-6 h-6 text-white"
                              fill="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ====== BELOW: TITLE / PRICE / DESC ====== */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-4 sm:p-6 space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 break-all">
              {post.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-slate-500">Giá phòng:</span>
            <span className="text-xl font-bold text-rose-600">
              {currentRoom?.price != null
                ? `${Number(currentRoom.price).toLocaleString("vi-VN")} đ/tháng`
                : "—"}
            </span>
            {currentRoom?.area && (
              <span className="text-sm text-slate-500">
                • {currentRoom.area} m²
              </span>
            )}
          </div>

          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">Mô tả</p>
            <div
              className="wysiwyg-content text-sm text-slate-700 break-words"
              dangerouslySetInnerHTML={{
                __html: post.descriptionHtml || "<p>Không có mô tả.</p>",
              }}
            />
          </div>
        </div>

        {/* ====== Location + amenities + rooms ====== */}
        <div className="border border-slate-200 rounded-2xl bg-white p-4 sm:p-6 space-y-4">
          <div>
            <p className="text-xs uppercase text-slate-400">
              Location (Plus Code / Map)
            </p>
            <p className="mt-1 text-sm text-slate-700 break-words">
              {displayLocation}
            </p>
          </div>

          {mapSrc && (
            <div>
              <div className="w-full h-64 rounded-xl overflow-hidden border border-slate-200">
                <iframe
                  title="Bản đồ vị trí phòng trọ"
                  src={mapSrc}
                  className="w-full h-full border-0 pointer-events-none"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen={false}
                />
              </div>
            </div>
          )}

          <div>
            <p className="text-xs uppercase text-slate-400 mb-2">
              Tiện nghi phòng
            </p>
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

          <div>
            <p className="text-xs uppercase text-slate-400 mb-2">
              Phòng trong bài đăng
            </p>
            {rooms.length === 0 ? (
              <p className="text-xs text-slate-500">Không có phòng.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {rooms.map((r, idx) => (
                  <button
                    key={r.roomId}
                    type="button"
                    onClick={() => changeRoom(idx)}
                    className={`px-4 py-2 rounded-2xl border text-sm flex items-center gap-1 ${
                      idx === roomIndex
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="break-all">
                      {r.roomName || `Phòng ${idx + 1}`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Author info (landlord self) */}
        {post.landlord && (
          <div className="border border-slate-200 rounded-2xl bg-white p-4 sm:p-6">
            <p className="text-xs uppercase text-slate-400">Chủ bài đăng</p>
            <p className="text-sm font-medium text-slate-800 mt-1 break-words">
              {post.landlord.name || "Bạn"}
            </p>
            <p className="text-xs text-slate-500 mt-1 break-words">
              Email: {post.landlord.email || "—"}
            </p>
            <p className="text-xs text-slate-500 break-words">
              SĐT: {post.landlord.phoneNumber || "—"}
            </p>
          </div>
        )}
      </div>

      {/* ====== Edit Modal (Pending only) ====== */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">
                Chỉnh sửa bài đăng (Pending)
              </h2>
              <button
                onClick={closeEditModal}
                className="p-2 hover:bg-slate-100 rounded-lg transition-all"
              >
                <svg
                  className="w-5 h-5 text-slate-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="p-6 space-y-4">
              {formError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-lg text-sm whitespace-pre-line">
                  {formError}
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, title: e.target.value }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="Nhập tiêu đề bài đăng"
                  required
                />
              </div>

              {/* Description - WYSIWYG */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                  <span className="text-xs text-slate-500 ml-2">
                    ({stripHtml(form.description).length || 0}/2000)
                  </span>
                </label>
                <div className="border border-slate-300 rounded-xl overflow-hidden bg-white">
                  <ReactQuill
                    theme="snow"
                    value={form.description}
                    onChange={(value) =>
                      setForm((s) => ({ ...s, description: value }))
                    }
                    modules={{
                      toolbar: [
                        [{ header: [1, 2, 3, false] }],
                        ["bold", "italic", "underline", "strike"],
                        [{ list: "ordered" }, { list: "bullet" }],
                        ["link"],
                        ["clean"],
                      ],
                    }}
                    formats={[
                      "header",
                      "bold",
                      "italic",
                      "underline",
                      "strike",
                      "list",
                      "bullet",
                      "link",
                    ]}
                    style={{ minHeight: 160 }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Nội dung gửi lên server sẽ là HTML.
                </p>
              </div>

              {/* Dates removed */}
              <div className="border rounded-xl p-4 bg-slate-50/60">
                <p className="text-sm font-medium text-slate-700 mb-1">
                  Publish / Expire
                </p>
                <p className="text-xs text-slate-500">
                  Landlord không chọn ngày đăng/hết hạn. Hệ thống sẽ tự set khi
                  Admin duyệt bài.
                </p>
              </div>

              {/* Property + Rooms */}
              <div className="border rounded-xl p-4 bg-slate-50/60 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      Gắn phòng vào bài đăng
                    </h3>
                    <p className="text-xs text-slate-500">
                      Phải chọn ít nhất một phòng (RoomIds) để bài đăng hợp lệ.
                    </p>
                  </div>
                  <div className="text-xs text-slate-500">
                    Đã chọn{" "}
                    <span className="font-semibold">
                      {selectedRoomIds.length}
                    </span>{" "}
                    phòng
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Nhà trọ (Property)
                  </label>
                  {loadingProperties ? (
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span className="w-4 h-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                      Đang tải danh sách nhà trọ...
                    </div>
                  ) : properties.length === 0 ? (
                    <p className="text-sm text-rose-500">
                      Bạn chưa có nhà trọ nào.
                    </p>
                  ) : (
                    <select
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      value={selectedPropertyId}
                      onChange={async (e) => {
                        const val = e.target.value;
                        setSelectedPropertyId(val);
                        setSelectedRoomIds([]);
                        if (val) {
                          await loadRoomsForProperty(Number(val));
                        } else {
                          setRoomsAll([]);
                        }
                      }}
                    >
                      <option value="">-- Chọn nhà trọ --</option>
                      {properties.map((p) => (
                        <option key={p.propertyId} value={p.propertyId}>
                          {p.propertyName} - {p.street}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {selectedPropertyId && (
                  <div className="border border-slate-200 rounded-xl bg-white/70 max-h-64 overflow-y-auto">
                    {loadingRooms ? (
                      <div className="p-4 text-sm text-slate-500 flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                        Đang tải danh sách phòng...
                      </div>
                    ) : roomsAll.length === 0 ? (
                      <div className="p-4 text-sm text-slate-500">
                        Nhà trọ này hiện chưa có phòng.
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {roomsAll.map((r) => {
                          const rid = Number(r.roomId);
                          const disabled = !r.isActive || r.isRent;
                          const checked = selectedRoomIds.includes(rid);
                          return (
                            <li
                              key={rid}
                              className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50"
                            >
                              <input
                                type="checkbox"
                                className="mt-1"
                                checked={checked}
                                disabled={disabled}
                                onChange={() => toggleRoom(rid)}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-sm font-medium text-slate-800 truncate">
                                    {r.roomName}
                                  </p>
                                  {disabled && (
                                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                                      {!r.isActive
                                        ? "Không hoạt động"
                                        : r.isRent
                                        ? "Đã cho thuê"
                                        : ""}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap gap-2">
                                  <span>
                                    Giá:{" "}
                                    <span className="font-semibold">
                                      {r.price?.toLocaleString("vi-VN")} đ
                                    </span>
                                  </span>
                                  {r.area && (
                                    <span>• Diện tích: {r.area} m²</span>
                                  )}
                                  {r.propertyName && (
                                    <span>• {r.propertyName}</span>
                                  )}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium rounded-xl hover:from-indigo-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all disabled:opacity-60"
                >
                  {saving ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="px-6 py-3 border-2 border-slate-300 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-all"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====== WYSIWYG display styles + Quill style nhẹ ====== */}
      <style>{`
        .wysiwyg-content ul {
          list-style: disc;
          padding-left: 1.25rem;
          margin: 0.5rem 0;
        }
        .wysiwyg-content ol {
          list-style: decimal;
          padding-left: 1.25rem;
          margin: 0.5rem 0;
        }
        .wysiwyg-content li { margin: 0.25rem 0; }
        .wysiwyg-content p { margin: 0.4rem 0; }
        .wysiwyg-content strong { font-weight: 700; }
        .wysiwyg-content em { font-style: italic; }
        .wysiwyg-content u { text-decoration: underline; }
        .wysiwyg-content s { text-decoration: line-through; }
        .wysiwyg-content a {
          color: #4f46e5;
          text-decoration: underline;
        }

        .ql-container.ql-snow { border: none; font-size: 0.875rem; }
        .ql-toolbar.ql-snow {
          border: none;
          border-bottom: 1px solid #e2e8f0;
        }
      `}</style>
    </>
  );
}
