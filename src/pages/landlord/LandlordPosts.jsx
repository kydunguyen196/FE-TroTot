// src/pages/landlord/LandlordPosts.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { getMyPosts, createPost } from "../../api/post";
import { getMyProperties } from "../../api/property";
import { listRoomsByProperty } from "../../api/room";
import { getCurrentPack } from "../../api/service";

// WYSIWYG
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

/** Helper: loại bỏ thẻ HTML để đếm ký tự / hiển thị snippet */
function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

/** ✅ Check gói dịch vụ hiện tại theo contract BE mới */
async function checkCanCreatePost(navigate) {
  try {
    const packRes = await getCurrentPack();

    if (!packRes?.hasActivePackage) {
      toast.warning(
        "Bạn hiện chưa đăng ký hoặc gói dịch vụ đã hết hạn, vui lòng đăng ký gói dịch vụ mới để sử dụng tính năng đăng tin."
      );
      navigate("/landlord/services");
      return false;
    }

    const left = packRes?.data?.availablePostLeft;
    const remainingDays = packRes?.data?.remainingDays;

    if (typeof remainingDays === "number" && remainingDays < 0) {
      toast.warning("Gói dịch vụ của bạn đã hết hạn. Vui lòng gia hạn.");
      navigate("/landlord/services");
      return false;
    }

    if (typeof left === "number" && left <= 0) {
      toast.warning("Bạn đã hết lượt đăng bài trong gói hiện tại.");
      navigate("/landlord/services");
      return false;
    }

    return true;
  } catch (e) {
    console.warn("Không kiểm tra được current pack:", e);
    return true; // tránh block nhầm
  }
}

export default function LandlordPosts() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  // Lọc & search
  const [searchTitle, setSearchTitle] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal create
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "", // HTML từ WYSIWYG
  });

  // Property & Room cho modal
  const [properties, setProperties] = useState([]);
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [selectedRoomIds, setSelectedRoomIds] = useState([]);

  // ✅ Current pack banner
  const [currentPack, setCurrentPack] = useState(null);

  useEffect(() => {
    loadAll();
    loadPackBanner();
  }, []);

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const posts = await getMyPosts();
      setList(posts);
    } catch (e) {
      const msg = e?.message || "Không tải được danh sách bài đăng của bạn.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function loadPackBanner() {
    try {
      const res = await getCurrentPack();
      setCurrentPack(res);
    } catch {
      setCurrentPack(null);
    }
  }

  // Thống kê trạng thái bài đăng (0/1/2)
  const stats = useMemo(() => {
    const s = { total: list.length, pending: 0, accepted: 0, rejected: 0 };
    for (const p of list) {
      if (p.status === 0) s.pending += 1;
      else if (p.status === 1) s.accepted += 1;
      else if (p.status === 2) s.rejected += 1;
    }
    return s;
  }, [list]);

  // Áp dụng search + filter
  const filteredList = list.filter((p) => {
    let ok = true;

    if (searchTitle.trim()) {
      ok =
        ok &&
        (p.title || "")
          .toLowerCase()
          .includes(searchTitle.trim().toLowerCase());
    }

    if (statusFilter !== "all") {
      const st = Number(statusFilter);
      ok = ok && p.status === st;
    }

    return ok;
  });

  async function loadPropertiesForModal() {
    try {
      setLoadingProperties(true);
      const res = await getMyProperties({ page: 1, pageSize: 50 });
      const data = Array.isArray(res) ? res : res?.data || [];
      setProperties(data);

      if (data.length > 0) {
        const firstId = String(data[0].propertyId);
        setSelectedPropertyId(firstId);
        await loadRoomsForProperty(Number(firstId));
      }
    } catch (e) {
      const msg = e?.message || "Không tải được danh sách nhà trọ.";
      toast.error(msg);
    } finally {
      setLoadingProperties(false);
    }
  }

  async function loadRoomsForProperty(propertyId) {
    if (!propertyId) {
      setRooms([]);
      return;
    }
    try {
      setLoadingRooms(true);
      const res = await listRoomsByProperty(propertyId);

      const data = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.rooms)
        ? res.rooms
        : [];

      setRooms(data);
    } catch (e) {
      const msg =
        e?.status === 403
          ? "Bạn không có quyền xem phòng của nhà trọ này."
          : e?.message || "Không tải được danh sách phòng.";
      toast.error(msg);
      setRooms([]);
    } finally {
      setLoadingRooms(false);
    }
  }

  function toggleRoom(roomId) {
    setSelectedRoomIds((prev) =>
      prev.includes(roomId)
        ? prev.filter((id) => id !== roomId)
        : [...prev, roomId]
    );
  }

  async function openModal() {
    const canCreate = await checkCanCreatePost(navigate);
    if (!canCreate) return;

    setFormError("");
    setForm({ title: "", description: "" });
    setSelectedPropertyId("");
    setSelectedRoomIds([]);
    setRooms([]);

    setShowModal(true);
    if (properties.length === 0) {
      loadPropertiesForModal();
    }
  }

  function closeModal() {
    if (saving) return;
    setShowModal(false);
    setFormError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    const canCreate = await checkCanCreatePost(navigate);
    if (!canCreate) return;

    const errors = [];
    const title = form.title.trim();
    const descriptionHtml = form.description || "";
    const descriptionPlain = stripHtml(descriptionHtml);

    if (!title) errors.push("Tiêu đề là bắt buộc.");
    else if (title.length < 3) errors.push("Tiêu đề phải có ít nhất 3 ký tự.");

    if (!descriptionPlain) errors.push("Mô tả là bắt buộc.");
    else if (descriptionPlain.length > 2000)
      errors.push("Mô tả (nội dung chữ) không được vượt quá 2000 ký tự.");

    if (selectedRoomIds.length === 0)
      errors.push("Phải chọn ít nhất một phòng cho bài đăng.");

    if (errors.length > 0) {
      const msg = errors.join("\n");
      setFormError(msg);
      toast.error(errors[0]);
      return;
    }

    const dto = {
      title,
      description: descriptionHtml,
      roomIds: selectedRoomIds.map((id) => Number(id)),
    };

    setSaving(true);
    try {
      const res = await createPost(dto);

      if (res?.noPack) {
        toast.warning(res.message || "Bạn chưa có gói dịch vụ.");
        navigate("/landlord/services");
        return;
      }

      const selectedRooms = rooms.filter((r) =>
        selectedRoomIds.includes(r.roomId)
      );

      const mergedPost = {
        ...res,
        rooms: selectedRooms.length ? selectedRooms : res.rooms || [],
      };

      setList((prev) => [mergedPost, ...prev]);
      toast.success("Tạo bài đăng thành công (đang chờ Admin duyệt).");
      setShowModal(false);
      loadPackBanner(); // refresh remaining posts
    } catch (e) {
      const msg = e?.body?.message || e?.message || "Tạo bài đăng thất bại.";
      setFormError(String(msg));
      toast.error(String(msg));
    } finally {
      setSaving(false);
    }
  }

  const statusText = (s) => {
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

  const descriptionLength = stripHtml(form.description).length;

  // ✅ Banner text theo yêu cầu mới
  const hasPack = !!currentPack?.hasActivePackage;
  const serviceName = currentPack?.data?.serviceName;
  const remainingDays = currentPack?.data?.remainingDays;
  const availablePostLeft = currentPack?.data?.availablePostLeft;

  const packText = hasPack
    ? `Gói dịch vụ ${serviceName || "—"} còn khả dụng trong ${
        typeof remainingDays === "number" ? remainingDays : "—"
      } ngày với ${
        typeof availablePostLeft === "number" ? availablePostLeft : "—"
      } lượt đăng bài.`
    : "Bạn hiện chưa đăng ký hoặc gói dịch vụ đã hết hạn, vui lòng đăng ký gói dịch vụ mới để sử dụng tính năng đăng tin.";

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* ✅ Banner pack */}
      <div className="bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-xl p-4 text-sm flex items-start gap-3">
        <svg
          className="w-5 h-5 mt-0.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 16h-1v-4h-1m1-4h.01M12 18.5a6.5 6.5 0 110-13 6.5 6.5 0 010 13z"
          />
        </svg>

        <div className="flex-1">{packText}</div>

        {!hasPack && (
          <button
            onClick={() => navigate("/landlord/services")}
            className="shrink-0 px-3 py-1.5 text-xs rounded-lg bg-white border border-indigo-300 text-indigo-700 hover:bg-indigo-100"
          >
            Xem gói dịch vụ
          </button>
        )}
      </div>

      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 8h10M7 12h6m-2 8h-4a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v7"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Quản lý Bài đăng
            </h1>
            <p className="text-slate-600 mt-1 text-sm sm:text-base">
              Tạo và theo dõi các bài đăng cho phòng trọ của bạn.
            </p>
          </div>
        </div>

        <button
          onClick={openModal}
          className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium rounded-xl hover:from-indigo-700 hover:to-purple-700 shadow-md hover:shadow-lg transition-all flex items-center gap-2"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          Tạo bài đăng
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Tổng bài đăng" value={stats.total} color="indigo" />
        <StatCard title="Pending" value={stats.pending} color="amber" />
        <StatCard title="Đã duyệt" value={stats.accepted} color="emerald" />
        <StatCard title="Bị từ chối" value={stats.rejected} color="rose" />
      </div>

      {/* List / Table container */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100 space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <svg
                className="w-5 h-5 text-indigo-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              Danh sách bài đăng
            </h3>
            <span className="ml-auto text-sm text-slate-600 font-normal">
              {filteredList.length}/{list.length} bài đăng
            </span>
          </div>

          {/* ✅ search + filter responsive */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
            <div className="flex-1 min-w-[200px]">
              <input
                type="text"
                value={searchTitle}
                onChange={(e) => setSearchTitle(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Tìm theo tiêu đề bài đăng..."
              />
            </div>
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="0">Pending</option>
                <option value="1">Accepted</option>
                <option value="2">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* ✅ NO horizontal scrollbar zone */}
        <div className="overflow-x-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
          ) : error && list.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-rose-600 font-medium">Error: {error}</p>
            </div>
          ) : filteredList.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-slate-600">
                Không có bài đăng nào phù hợp bộ lọc hiện tại.
              </p>
            </div>
          ) : (
            <>
              {/* ✅ MOBILE: card list (no table => no overflow) */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredList.map((p) => (
                  <PostCardMobile
                    key={p.postId}
                    p={p}
                    statusText={statusText}
                    onClick={() => navigate(`/landlord/posts/${p.postId}`)}
                  />
                ))}
              </div>

              {/* ✅ DESKTOP: table */}
              <div className="hidden md:block">
                <table className="w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <Th>ID</Th>
                      <Th>Tiêu đề</Th>
                      <Th>Giá (min)</Th>
                      <Th>Địa chỉ</Th>
                      <Th>Rooms</Th>
                      <Th>Trạng thái</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredList.map((p) => {
                      const st = statusText(p.status);
                      const roomsCount = Array.isArray(p.rooms)
                        ? p.rooms.length
                        : 0;

                      return (
                        <tr
                          key={p.postId}
                          className="hover:bg-indigo-50/40 transition-colors cursor-pointer"
                          onClick={() =>
                            navigate(`/landlord/posts/${p.postId}`)
                          }
                        >
                          <Td className="w-[70px]">
                            <span className="font-mono text-indigo-600 font-semibold">
                              #{p.postId}
                            </span>
                          </Td>

                          <Td className="min-w-0">
                            <div className="min-w-0">
                              <p className="font-medium text-slate-800 truncate">
                                {p.title || "(No title)"}
                              </p>
                              {p.descriptionPlain && (
                                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                  {p.descriptionPlain}
                                </p>
                              )}
                            </div>
                          </Td>

                          <Td className="w-[140px] whitespace-nowrap">
                            {p.price != null ? (
                              <span className="font-semibold text-slate-800">
                                {p.price.toLocaleString("vi-VN")} đ
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </Td>

                          <Td className="w-[260px]">
                            {p.address ? (
                              <span className="text-sm text-slate-600 line-clamp-2">
                                {p.address}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-sm">—</span>
                            )}
                          </Td>

                          <Td className="w-[80px] whitespace-nowrap">
                            <span className="text-sm text-slate-700">
                              {roomsCount}
                            </span>
                          </Td>

                          <Td className="w-[120px] whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${st.cls}`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
                              {st.text}
                            </span>
                          </Td>

                          
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 bg-slate-50 text-xs text-slate-500">
          
        </div>
      </div>

      {/* Modal Create Post */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-xl font-bold text-slate-800">
                Tạo bài đăng mới
              </h2>
              <button
                onClick={closeModal}
                className="p-2 hover:bg-slate-100 rounded-lg transition-all"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-lg text-sm whitespace-pre-line">
                  {formError}
                </div>
              )}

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

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                  <span className="text-xs text-slate-500 ml-2">
                    ({descriptionLength}/2000)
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

              <div className="border rounded-xl p-4 bg-slate-50/60">
                <p className="text-sm font-medium text-slate-700 mb-1">
                  Trạng thái khi tạo mới
                </p>
                <p className="text-xs text-slate-500">
                  Bài đăng mới sẽ ở <b>Status = 0 (Pending)</b>.
                  PublishDate/ExpireDate được Admin set khi duyệt.
                </p>
              </div>

              <div className="border rounded-xl p-4 bg-slate-50/60 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      Gắn phòng vào bài đăng
                    </h3>
                    <p className="text-xs text-slate-500">
                      Phải chọn ít nhất một phòng (RoomIds).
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
                      Bạn chưa có nhà trọ nào. Hãy tạo nhà trọ trước khi tạo bài
                      đăng.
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
                          setRooms([]);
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
                    ) : rooms.length === 0 ? (
                      <div className="p-4 text-sm text-slate-500">
                        Nhà trọ này hiện chưa có phòng.
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {rooms.map((r) => {
                          const disabled = !r.isActive || r.isRent;
                          const checked = selectedRoomIds.includes(r.roomId);
                          return (
                            <li
                              key={r.roomId}
                              className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50"
                            >
                              <input
                                type="checkbox"
                                className="mt-1"
                                checked={checked}
                                disabled={disabled}
                                onChange={() => toggleRoom(r.roomId)}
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

              {/* ✅ sticky actions for mobile */}
              <div className="flex gap-3 pt-2 sticky bottom-0 bg-white pb-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium rounded-xl hover:from-indigo-700 hover:to-purple-700 shadow-md hover:shadow-lg transition-all disabled:opacity-60"
                >
                  {saving ? "Đang tạo..." : "Tạo bài đăng"}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 border-2 border-slate-300 text-slate-700 text-sm font-medium rounded-xl hover:bg-slate-50 transition-all"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .ql-container.ql-snow { border: none; font-size: 0.875rem; }
        .ql-toolbar.ql-snow { border: none; border-bottom: 1px solid #e2e8f0; }
      `}</style>
    </div>
  );
}

/* ==== Mobile Card Item (no horizontal scroll) ==== */
function PostCardMobile({ p, statusText, onClick }) {
  const st = statusText(p.status);
  const roomsCount = Array.isArray(p.rooms) ? p.rooms.length : 0;

  return (
    <button
      onClick={onClick}
      className="w-full text-left p-4 bg-white hover:bg-slate-50 transition space-y-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-slate-800 line-clamp-2">
            {p.title || "(No title)"}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            #{p.postId} • {p.createAt || "—"}
          </p>
        </div>

        <span
          className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${st.cls}`}
        >
          {st.text}
        </span>
      </div>

      <div className="flex items-center gap-3 text-sm">
        <div className="text-slate-800 font-semibold">
          {p.price != null ? `${p.price.toLocaleString("vi-VN")} đ` : "—"}
        </div>
        <div className="text-slate-500">•</div>
        <div className="text-slate-700">{roomsCount} phòng</div>
      </div>

      {p.address && (
        <p className="text-sm text-slate-600 line-clamp-2">{p.address}</p>
      )}

      {p.descriptionPlain && (
        <p className="text-xs text-slate-500 line-clamp-2">
          {p.descriptionPlain}
        </p>
      )}
    </button>
  );
}

/* ==== Small reusable table components ==== */
function Th({ children }) {
  return (
    <th className="text-left font-semibold px-6 py-3 text-xs uppercase tracking-wide text-slate-500 whitespace-nowrap">
      {children}
    </th>
  );
}
function Td({ children, className = "" }) {
  return (
    <td className={`px-6 py-4 text-sm align-top ${className}`}>
      {children}
    </td>
  );
}
function StatCard({ title, value, color }) {
  const colorMap = {
    indigo: "from-indigo-500 to-purple-500",
    amber: "from-amber-500 to-orange-500",
    emerald: "from-emerald-500 to-teal-500",
    rose: "from-rose-500 to-pink-500",
  };
  const gradient = colorMap[color] || colorMap.indigo;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 sm:p-6 hover:shadow-xl transition-all">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600 mb-1">{title}</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800">
            {value}
          </p>
        </div>
        <div
          className={`p-3 sm:p-4 bg-gradient-to-br ${gradient} rounded-2xl shadow-lg`}
        >
          <svg
            className="w-6 h-6 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 7H7v10h10v-6m-4-4l4 4m0-4v4h-4"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
