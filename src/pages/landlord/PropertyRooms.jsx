// src/pages/PropertyRooms.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import { getAccountById } from "../../api/account";
import { getCurrentAccountId } from "../../auth/auth";
import {
  listRoomsByProperty,
  getRoomById,
  createRoom,
  updateRoom,
} from "../../api/room";
import {
  getAllAmenities,
  createAmenity as apiCreateAmenity,
} from "../../api/amenity";
import { getPropertyById } from "../../api/property";

import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

/* ---------------- utils ---------------- */
function createMarkup(html) {
  return { __html: html || "" };
}
function stripHtml(html) {
  if (!html) return "";
  const div = document.createElement("div");
  div.innerHTML = html;
  return (div.textContent || div.innerText || "").replace(/\s+/g, " ").trim();
}
const BADGE_ACTIVE = (is) =>
  is
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : "bg-slate-100 text-slate-700 border-slate-200";

const BADGE_RENT = (is) =>
  is
    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
    : "bg-purple-50 text-purple-700 border-purple-200";

function isVideoFile(fileOrUrl) {
  if (!fileOrUrl) return false;
  const name = typeof fileOrUrl === "string" ? fileOrUrl : fileOrUrl.name || "";
  return /\.(mp4|mov|avi|mkv|webm)$/i.test(name);
}
function isVideoUrl(url) {
  if (!url) return false;
  return /\.(mp4|mov|avi|mkv|webm)$/i.test(url);
}

/* ---------------- page ---------------- */

export default function PropertyRooms() {
  const nav = useNavigate();
  const { propertyId: propertyIdParam } = useParams();
  const propertyId = Number(propertyIdParam);

  const pidValid = useMemo(
    () => Number.isFinite(propertyId) && propertyId > 0,
    [propertyId]
  );

  const [propertyDesc, setPropertyDesc] = useState("");

  // list state
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  // paging
  const [page, setPage] = useState(1);
  const [pageSize] = useState(9);
  const [totalPages, setTotalPages] = useState(0);

  // filters
  const [filters, setFilters] = useState({
    keyword: "",
    isActive: null,
    isRent: null,
    minPrice: "",
    maxPrice: "",
    minArea: "",
    maxArea: "",
    amenityIds: [],
  });

  // detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const [mediaIndex, setMediaIndex] = useState(0);

  // Amenities options
  const [amenityOptions, setAmenityOptions] = useState([]);

  // CREATE state
  const [createOpen, setCreateOpen] = useState(false);
  const [createErr, setCreateErr] = useState("");
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    PropertyId: propertyId,
    RoomName: "",
    Price: "",
    Area: "",
    Description: "",
    AmenityIds: [],
    Images: [],
    previewUrls: [],
  });

  // Quick add amenity
  const [newAmenityOpen, setNewAmenityOpen] = useState(false);
  const [newAmenityName, setNewAmenityName] = useState("");
  const [newAmenityErr, setNewAmenityErr] = useState("");
  const [newAmenityLoading, setNewAmenityLoading] = useState(false);

  // EDIT state
  const [editErr, setEditErr] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    id: null,
    RoomName: "",
    Price: "",
    Area: "",
    Description: "",
    IsActive: true,
    IsRent: false,
    AmenityIds: [],
    Images: [],
    ImagesToDelete: [],
    _currentImages: [],
    NewPreviewUrls: [],
  });

  const rows = useMemo(() => list ?? [], [list]);

  /* ---------------- loaders ---------------- */

  const reload = async (nextPage = page) => {
    if (!pidValid) {
      setError("Invalid property id.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await listRoomsByProperty(propertyId, {
        page: nextPage,
        pageSize,
        ...filters,
        minPrice: filters.minPrice || null,
        maxPrice: filters.maxPrice || null,
        minArea: filters.minArea || null,
        maxArea: filters.maxArea || null,
      });

      setList(res.data || []);
      setPage(res.currentPage || nextPage);
      setTotalPages(res.totalPages || 0);
    } catch (e) {
      setError(e?.message || "Failed to load rooms.");
      setList([]);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  };

  const loadAmenityOptions = async () => {
    try {
      const items = await getAllAmenities();
      setAmenityOptions(items || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadPropertyDesc = async () => {
    if (!pidValid) return;
    try {
      const p = await getPropertyById(propertyId);
      setPropertyDesc(p?.description || "");
    } catch (e) {
      console.warn("Cannot load property description:", e?.message);
      setPropertyDesc("");
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const id = getCurrentAccountId?.();
        if (!id) throw new Error("You are not signed in.");
        const me = await getAccountById(id);
        if (me?.roleId !== 3)
          throw new Error("Only Landlord can access this page.");

        await Promise.all([loadAmenityOptions(), loadPropertyDesc()]);
        await reload(1);
      } catch (e) {
        setError(e?.message || "Unable to load data.");
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  /* ---------------- detail (view + edit) ---------------- */

  const openDetail = async (row) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetail(null);
    setEditErr("");
    setMediaIndex(0);

    try {
      const d = await getRoomById(row.roomId);
      setDetail(d);

      if (!amenityOptions.length) await loadAmenityOptions();

      setEditForm({
        id: d.roomId,
        RoomName: d.roomName || "",
        Price: Number.isFinite(d.price) ? d.price : "",
        Area: Number.isFinite(d.area) ? d.area : "",
        Description: d.description || "",
        IsActive: !!d.isActive,
        IsRent: !!d.isRent,
        AmenityIds: Array.isArray(d.amenities)
          ? d.amenities.map((a) => a.amenityId)
          : [],
        Images: [],
        ImagesToDelete: [],
        _currentImages: Array.isArray(d.images) ? d.images : [],
        NewPreviewUrls: [],
      });
    } catch (e) {
      toast.error(e?.message || "Unable to load room.");
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    if (editForm.NewPreviewUrls?.length) {
      editForm.NewPreviewUrls.forEach((u) => URL.revokeObjectURL(u));
    }
    setDetailOpen(false);
  };

  const mediaList = Array.isArray(detail?.images) ? detail.images : [];
  const currentMedia = mediaList[mediaIndex] || null;

  const prevMedia = () => {
    if (!mediaList.length) return;
    setMediaIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length);
  };
  const nextMedia = () => {
    if (!mediaList.length) return;
    setMediaIndex((prev) => (prev + 1) % mediaList.length);
  };

  /* ---------------- create ---------------- */

  const openCreate = async () => {
    setCreateErr("");

    if (createForm.previewUrls?.length) {
      createForm.previewUrls.forEach((u) => URL.revokeObjectURL(u));
    }

    if (!amenityOptions.length) await loadAmenityOptions();
    if (!propertyDesc) await loadPropertyDesc();

    setCreateForm({
      PropertyId: propertyId,
      RoomName: "",
      Price: "",
      Area: "",
      Description: propertyDesc || "",
      AmenityIds: [],
      Images: [],
      previewUrls: [],
    });

    setCreateOpen(true);
  };

  const closeCreate = () => {
    if (createForm.previewUrls?.length) {
      createForm.previewUrls.forEach((u) => URL.revokeObjectURL(u));
    }
    setCreateOpen(false);
  };

  const onToggleAmenityCreate = (id, checked) => {
    setCreateForm((s) => {
      const set = new Set(s.AmenityIds);
      if (checked) set.add(id);
      else set.delete(id);
      return { ...s, AmenityIds: Array.from(set) };
    });
  };

  const handleCreateAmenity = async () => {
    try {
      setNewAmenityErr("");
      setNewAmenityLoading(true);
      if (!newAmenityName.trim()) {
        setNewAmenityErr("Amenity name is required.");
        return;
      }
      await apiCreateAmenity(newAmenityName.trim());
      setNewAmenityName("");
      setNewAmenityOpen(false);
      await loadAmenityOptions();
    } catch (e) {
      setNewAmenityErr(
        e?.body?.message || e?.message || "Create amenity failed."
      );
    } finally {
      setNewAmenityLoading(false);
    }
  };

  const onChangeCreateImages = (filesList) => {
    const newFiles = Array.from(filesList || []);
    if (!newFiles.length) return;

    const newUrls = newFiles.map((f) => URL.createObjectURL(f));

    setCreateForm((s) => ({
      ...s,
      Images: [...s.Images, ...newFiles],
      previewUrls: [...s.previewUrls, ...newUrls],
    }));
  };

  const removeCreateMediaAt = (idx) => {
    setCreateForm((s) => {
      const Images = [...s.Images];
      const previewUrls = [...s.previewUrls];

      const removedUrl = previewUrls[idx];
      if (removedUrl) URL.revokeObjectURL(removedUrl);

      Images.splice(idx, 1);
      previewUrls.splice(idx, 1);

      return { ...s, Images, previewUrls };
    });
  };

  const submitCreate = async () => {
    setCreateErr("");

    const priceNum = Number(createForm.Price);
    const areaNum = Number(createForm.Area);
    const descPlain = stripHtml(createForm.Description);

    if (!createForm.RoomName?.trim()) {
      setCreateErr("Room name is required.");
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setCreateErr("Price must be positive.");
      return;
    }
    if (!Number.isFinite(areaNum) || areaNum <= 0) {
      setCreateErr("Area must be positive.");
      return;
    }
    if (!descPlain) {
      setCreateErr("Description is required.");
      return;
    }
    if (descPlain.length > 2000) {
      setCreateErr("Description không được vượt quá 2000 ký tự.");
      return;
    }

    setCreating(true);
    try {
      await createRoom({
        PropertyId: createForm.PropertyId,
        RoomName: createForm.RoomName.trim(),
        Price: priceNum,
        Area: areaNum,
        Description: createForm.Description || "",
        AmenityIds: createForm.AmenityIds,
        Images: createForm.Images,
      });

      createForm.previewUrls.forEach((u) => URL.revokeObjectURL(u));
      setCreateOpen(false);
      await reload(1);
      toast.success("Room created successfully.");
    } catch (e) {
      const errs =
        e?.body?.errors
          ? Object.entries(e.body.errors)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
            .join("\n")
          : e?.message;
      setCreateErr(errs || "Create failed.");
    } finally {
      setCreating(false);
    }
  };

  /* ---------------- edit ---------------- */

  const toggleDeleteImage = (publicId, checked) => {
    setEditForm((s) => {
      const set = new Set(s.ImagesToDelete);
      if (checked) set.add(publicId);
      else set.delete(publicId);
      return { ...s, ImagesToDelete: Array.from(set) };
    });
  };

  const onToggleAmenityEdit = (id, checked) => {
    setEditForm((s) => {
      const set = new Set(s.AmenityIds || []);
      if (checked) set.add(id);
      else set.delete(id);
      return { ...s, AmenityIds: Array.from(set) };
    });
  };

  const onChangeEditImages = (filesList) => {
    const newFiles = Array.from(filesList || []);
    if (!newFiles.length) return;

    const newUrls = newFiles.map((f) => URL.createObjectURL(f));

    setEditForm((s) => ({
      ...s,
      Images: [...(s.Images || []), ...newFiles],
      NewPreviewUrls: [...(s.NewPreviewUrls || []), ...newUrls],
    }));
  };

  const removeEditNewMediaAt = (idx) => {
    setEditForm((s) => {
      const Images = [...(s.Images || [])];
      const NewPreviewUrls = [...(s.NewPreviewUrls || [])];

      const removedUrl = NewPreviewUrls[idx];
      if (removedUrl) URL.revokeObjectURL(removedUrl);

      Images.splice(idx, 1);
      NewPreviewUrls.splice(idx, 1);

      return { ...s, Images, NewPreviewUrls };
    });
  };

  const submitEdit = async () => {
    if (!editForm.id) return;
    setEditErr("");
    setEditSaving(true);

    const descPlain = stripHtml(editForm.Description);
    if (!descPlain) {
      setEditErr("Description is required.");
      setEditSaving(false);
      return;
    }
    if (descPlain.length > 2000) {
      setEditErr("Description không được vượt quá 2000 ký tự.");
      setEditSaving(false);
      return;
    }

    try {
      const payload = {
        RoomName: String(editForm.RoomName),
        Price: Number(editForm.Price),
        Area: Number(editForm.Area),
        Description: String(editForm.Description || ""),
        IsActive: Boolean(editForm.IsActive),
        IsRent: Boolean(editForm.IsRent),
        AmenityIds: Array.isArray(editForm.AmenityIds)
          ? editForm.AmenityIds
          : [],
        Images: Array.isArray(editForm.Images) ? editForm.Images : [],
        ImagesToDelete: Array.isArray(editForm.ImagesToDelete)
          ? editForm.ImagesToDelete
          : [],
      };

      await updateRoom(editForm.id, payload);
      await reload(page);

      const d = await getRoomById(editForm.id);
      setDetail(d);
      setMediaIndex(0);

      if (editForm.NewPreviewUrls?.length) {
        editForm.NewPreviewUrls.forEach((u) => URL.revokeObjectURL(u));
      }

      setEditForm({
        id: d.roomId,
        RoomName: d.roomName || "",
        Price: Number.isFinite(d.price) ? d.price : "",
        Area: Number.isFinite(d.area) ? d.area : "",
        Description: d.description || "",
        IsActive: !!d.isActive,
        IsRent: !!d.isRent,
        AmenityIds: Array.isArray(d.amenities)
          ? d.amenities.map((a) => a.amenityId)
          : [],
        Images: [],
        ImagesToDelete: [],
        _currentImages: Array.isArray(d.images) ? d.images : [],
        NewPreviewUrls: [],
      });

      toast.success("Room updated successfully.");
    } catch (e) {
      setEditErr(e?.body?.message || e?.message || "Update failed.");
    } finally {
      setEditSaving(false);
    }
  };

  /* ---------------- soft deactivate / activate ---------------- */

  const onDeactivate = async (row) => {
    if (!confirm("Deactivate this room? (soft delete)")) return;
    setBusyId(row.roomId);
    try {
      const amenityIds = Array.isArray(row.amenities)
        ? row.amenities.map((a) => a.amenityId)
        : [];
      await updateRoom(row.roomId, {
        RoomName: row.roomName,
        Price: row.price,
        Area: row.area,
        Description: row.description || "",
        IsActive: false,
        IsRent: row.isRent,
        AmenityIds: amenityIds,
        Images: [],
        ImagesToDelete: [],
      });
      await reload(page);
      toast.success("Room deactivated.");
    } catch (e) {
      toast.error(e?.body?.message || e?.message || "Deactivate failed.");
    } finally {
      setBusyId(null);
    }
  };

  const onActivate = async (row) => {
    setBusyId(row.roomId);
    try {
      const amenityIds = Array.isArray(row.amenities)
        ? row.amenities.map((a) => a.amenityId)
        : [];
      await updateRoom(row.roomId, {
        RoomName: row.roomName,
        Price: row.price,
        Area: row.area,
        Description: row.description || "",
        IsActive: true,
        IsRent: row.isRent,
        AmenityIds: amenityIds,
        Images: [],
        ImagesToDelete: [],
      });
      await reload(page);
      toast.success("Room activated.");
    } catch (e) {
      toast.error(e?.body?.message || e?.message || "Activate failed.");
    } finally {
      setBusyId(null);
    }
  };

  /* ---------------- filter helpers ---------------- */

  const toggleFilterAmenity = (id, checked) => {
    setFilters((s) => {
      const set = new Set(s.amenityIds || []);
      if (checked) set.add(id);
      else set.delete(id);
      return { ...s, amenityIds: Array.from(set) };
    });
  };

  const applyFilters = async () => {
    setPage(1);
    await reload(1);
  };

  const resetFilters = async () => {
    setFilters({
      keyword: "",
      isActive: null,
      isRent: null,
      minPrice: "",
      maxPrice: "",
      minArea: "",
      maxArea: "",
      amenityIds: [],
    });
    setPage(1);
    await reload(1);
  };

  const createDescLen = stripHtml(createForm.Description).length;
  const editDescLen = stripHtml(editForm.Description).length;

  /* ---------------- UI ---------------- */

  const stats = {
    total: rows.length,
    active: rows.filter((r) => r.isActive).length,
    inactive: rows.filter((r) => !r.isActive).length,
    rented: rows.filter((r) => r.isRent).length,
  };

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="p-3 sm:p-4 bg-gradient-to-br from-indigo-500 to-sky-600 rounded-2xl shadow-lg">
            <RoomIcon />
          </div>
          <div>
            <button
              onClick={() => nav(-1)}
              className="text-xs sm:text-sm text-slate-600 hover:text-slate-900"
            >
              ← Back
            </button>
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-sky-600 bg-clip-text text-transparent">
              Danh sách phòng trọ #{propertyId}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Quản lý phòng, hình ảnh, tiện nghi và trạng thái.
            </p>
          </div>
        </div>

        <button
          onClick={openCreate}
          className="w-full md:w-auto px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-semibold rounded-xl hover:from-emerald-600 hover:to-teal-600 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
        >
          <PlusIcon />
          Tạo phòng trọ mới
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 lg:gap-6">
        <StatCard
          icon={<ListIcon className="w-6 h-6" />}
          title="Tổng số phòng"
          value={stats.total}
          subtitle="Tất cả phòng trong nhà trọ"
          color="blue"
        />
        <StatCard
          icon={<CheckCircleIcon className="w-6 h-6" />}
          title="Đang hoạt động"
          value={stats.active}
          subtitle="Có thể cho thuê"
          color="green"
        />
        <StatCard
          icon={<PauseIcon className="w-6 h-6" />}
          title="Tạm khóa"
          value={stats.inactive}
          subtitle="Không cho thuê tạm thời"
          color="amber"
        />
        <StatCard
          icon={<KeyIcon className="w-6 h-6" />}
          title="Đã có người thuê"
          value={stats.rented}
          subtitle="Đang ở"
          color="red"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <FilterIcon />
            Bộ lọc tìm kiếm
          </h3>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Tìm theo từ khóa */}
            <input
              className={inputBase}
              placeholder="Tìm tên phòng, địa chỉ, mã phòng..."
              value={filters.keyword}
              onChange={(e) =>
                setFilters((s) => ({ ...s, keyword: e.target.value }))
              }
            />

            {/* Trạng thái hoạt động */}
            <select
              className={inputBase}
              value={filters.isActive === null ? "" : String(filters.isActive)}
              onChange={(e) =>
                setFilters((s) => ({
                  ...s,
                  isActive: e.target.value === "" ? null : e.target.value === "true",
                }))
              }
            >
              <option value="">Tất cả trạng thái</option>
              <option value="true">Đang hoạt động</option>
              <option value="false">Đã khóa / Ngừng cho thuê</option>
            </select>

            {/* Trạng thái thuê */}
            <select
              className={inputBase}
              value={filters.isRent === null ? "" : String(filters.isRent)}
              onChange={(e) =>
                setFilters((s) => ({
                  ...s,
                  isRent: e.target.value === "" ? null : e.target.value === "true",
                }))
              }
            >
              <option value="">Tất cả phòng</option>
              <option value="true">Đã có người thuê</option>
              <option value="false">Còn trống</option>
            </select>

            {/* Khoảng giá thuê */}
            <div className="flex gap-2">
              <input
                className={`${inputBase} w-1/2`}
                placeholder="Giá từ (₫)"
                value={filters.minPrice}
                onChange={(e) =>
                  setFilters((s) => ({ ...s, minPrice: e.target.value }))
                }
              />
              <input
                className={`${inputBase} w-1/2`}
                placeholder="Giá đến (₫)"
                value={filters.maxPrice}
                onChange={(e) =>
                  setFilters((s) => ({ ...s, maxPrice: e.target.value }))
                }
              />
            </div>

            {/* Diện tích */}
            <div className="flex gap-2 md:col-span-2">
              <input
                className={`${inputBase} w-1/2`}
                placeholder="Diện tích từ (m²)"
                value={filters.minArea}
                onChange={(e) =>
                  setFilters((s) => ({ ...s, minArea: e.target.value }))
                }
              />
              <input
                className={`${inputBase} w-1/2`}
                placeholder="Diện tích đến (m²)"
                value={filters.maxArea}
                onChange={(e) =>
                  setFilters((s) => ({ ...s, maxArea: e.target.value }))
                }
              />
            </div>
          </div>

          {/* Tiện ích đi kèm */}
          {amenityOptions.length > 0 && (
            <div className="pt-2">
              <p className="text-sm font-medium text-slate-700 mb-3">Tiện ích có sẵn:</p>
              <div className="flex flex-wrap gap-2">
                {amenityOptions.map((a) => {
                  const checked = filters.amenityIds.includes(a.amenityId);
                  return (
                    <label
                      key={a.amenityId}
                      className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium cursor-pointer transition-all ${checked
                        ? "bg-indigo-100 border-indigo-300 text-indigo-800 shadow-sm"
                        : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <input
                        type="checkbox"
                        className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                        checked={checked}
                        onChange={(e) =>
                          toggleFilterAmenity(a.amenityId, e.target.checked)
                        }
                      />
                      {a.amenityName}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Nút áp dụng & xóa lọc */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <button
              onClick={applyFilters}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 text-white text-sm font-semibold hover:from-indigo-700 hover:to-indigo-800 transition shadow-md"
            >
              Áp dụng bộ lọc
            </button>
            <button
              onClick={resetFilters}
              className="px-6 py-3 rounded-xl border-2 border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
            >
              Xóa toàn bộ lọc
            </button>
          </div>
        </div>
      </div>
      {/* Rooms list */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <RoomListIcon />
            Danh sách phòng
            <span className="ml-auto text-sm text-slate-600 font-normal">
              {rows.length} Phòng (page {page}/{Math.max(totalPages, 1)})
            </span>
          </h3>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : error && rows.length === 0 ? (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
              <XIcon />
            </div>
            <p className="text-red-600 font-medium">Error: {error}</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mb-4">
              <EmptyIcon />
            </div>
            <p className="text-slate-600">No rooms found.</p>
          </div>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 p-5 sm:p-6">
              {rows.map((r) => (
                <div
                  key={r.roomId}
                  className="group cursor-pointer rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-lg hover:border-indigo-200 transition-all duration-200 overflow-hidden flex flex-col"
                  onClick={() => openDetail(r)}
                >
                  <div className="p-5 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-lg text-slate-900 truncate">
                        {r.roomName}
                      </h3>
                      <span className="text-[11px] text-slate-400 font-mono">
                        #{r.roomId}
                      </span>
                    </div>

                    <div className="mt-2 text-sm text-slate-700">
                      Giá: <b>{r.price}d</b> — Diện tích: <b>{r.area} m²</b>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <span
                        className={`px-3 py-0.5 text-xs font-medium rounded-full border ${BADGE_ACTIVE(
                          r.isActive
                        )}`}
                      >
                        {r.isActive ? "Hoạt động" : "Ngừng hoạt động"}
                      </span>
                      <span
                        className={`px-3 py-0.5 text-xs font-medium rounded-full border ${BADGE_RENT(
                          r.isRent
                        )}`}
                      >
                        {r.isRent ? "Đã cho thuê" : "Chưa cho thuê"}
                      </span>
                    </div>

                    {r.description && (
                      <div
                        className="mt-3 text-sm text-slate-700 prose prose-sm max-w-none line-clamp-4"
                        dangerouslySetInnerHTML={createMarkup(r.description)}
                      />
                    )}

                    {r.amenities?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {r.amenities.slice(0, 3).map((a) => (
                          <span
                            key={a.amenityId}
                            className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
                          >
                            {a.amenityName}
                          </span>
                        ))}
                        {r.amenities.length > 3 && (
                          <span className="text-xs text-slate-400">
                            +{r.amenities.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 flex justify-end">
                    {r.isActive ? (
                      <button
                        disabled={busyId === r.roomId}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeactivate(r);
                        }}
                        className="px-3 py-1.5 rounded-full text-sm font-medium transition text-rose-700 border border-rose-200 hover:bg-rose-50 disabled:opacity-50"
                      >
                        Vô hiệu hoá
                      </button>
                    ) : (
                      <button
                        disabled={busyId === r.roomId}
                        onClick={(e) => {
                          e.stopPropagation();
                          onActivate(r);
                        }}
                        className="px-3 py-1.5 rounded-full text-sm font-medium transition text-emerald-700 border border-emerald-200 hover:bg-emerald-50 disabled:opacity-50"
                      >
                        Hoạt động
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 sm:px-6 pb-6">
              <div className="text-sm text-slate-600">
                Total: <b>{stats.total}</b> phòng trọ
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-sm disabled:opacity-50 hover:bg-slate-50"
                >
                  Prev
                </button>

                {Array.from({ length: Math.max(totalPages, 1) }, (_, i) => i + 1)
                  .filter(
                    (pnum) =>
                      pnum === 1 ||
                      pnum === totalPages ||
                      Math.abs(pnum - page) <= 1
                  )
                  .map((pnum, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showDots = prev && pnum - prev > 1;

                    return (
                      <span key={pnum} className="flex items-center gap-2">
                        {showDots && (
                          <span className="px-1 text-slate-400">…</span>
                        )}
                        <button
                          onClick={() => setPage(pnum)}
                          className={`min-w-[36px] px-3 py-1.5 rounded-lg text-sm border transition ${pnum === page
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "border-slate-300 text-slate-700 hover:bg-slate-50"
                            }`}
                        >
                          {pnum}
                        </button>
                      </span>
                    );
                  })}

                <button
                  disabled={totalPages === 0 || page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-sm disabled:opacity-50 hover:bg-slate-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ---------------- CREATE MODAL ---------------- */}
      {createOpen && (
        <Modal
          onClose={closeCreate}
          title="Tạo phòng mới"
          size="lg"
          footer={
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={closeCreate}
                type="button"
                className="px-5 py-3 rounded-xl border-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition"
              >
                Hủy bỏ
              </button>

              <button
                onClick={submitCreate}
                disabled={creating}
                className="flex-1 px-6 py-3 rounded-xl text-white font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-60
                     bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
              >
                {creating ? "Đang tạo phòng..." : "Tạo phòng ngay"}
              </button>
            </div>
          }
        >
          {/* Thông báo lỗi */}
          {createErr && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-5 py-4 rounded-xl text-sm font-medium whitespace-pre-line mb-6">
              {createErr}
            </div>
          )}

          <div className="space-y-7">
            {/* Thông tin cơ bản */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-md p-6">
              <h4 className="font-bold text-lg text-slate-800 mb-5 flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-indigo-600"></span>
                Thông tin phòng
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Tên phòng (hoặc mã phòng) *">
                  <input
                    className={inputBase}
                    placeholder="VD: Phòng 101, Phòng trọ A1, Phòng VIP 2"
                    value={createForm.RoomName}
                    onChange={(e) =>
                      setCreateForm((s) => ({ ...s, RoomName: e.target.value }))
                    }
                  />
                </Field>

                <Field label="Giá thuê mỗi tháng (₫) *">
                  <input
                    className={inputBase}
                    type="number"
                    min="0"
                    placeholder="VD: 2500000"
                    value={createForm.Price}
                    onChange={(e) =>
                      setCreateForm((s) => ({ ...s, Price: e.target.value }))
                    }
                  />
                </Field>

                <Field label="Diện tích (m²) *">
                  <input
                    className={inputBase}
                    type="number"
                    min="1"
                    step="0.5"
                    placeholder="VD: 25"
                    value={createForm.Area}
                    onChange={(e) =>
                      setCreateForm((s) => ({ ...s, Area: e.target.value }))
                    }
                  />
                </Field>

                {/* Mô tả chi tiết */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Mô tả phòng <span className="text-slate-500 font-normal">({createDescLen}/2000 ký tự)</span>
                  </label>
                  <div className="border border-slate-300 rounded-xl overflow-hidden bg-white shadow-sm">
                    <ReactQuill
                      theme="snow"
                      value={createForm.Description}
                      onChange={(v) =>
                        setCreateForm((s) => ({ ...s, Description: v }))
                      }
                      placeholder="Mô tả chi tiết: nội thất, hướng phòng, view, giờ giấc, nội quy riêng..."
                      modules={{
                        toolbar: [
                          [{ header: [1, 2, 3, false] }],
                          ["bold", "italic", "underline"],
                          [{ list: "ordered" }, { list: "bullet" }],
                          ["link"],
                          ["clean"],
                        ],
                      }}
                      style={{ minHeight: "180px" }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Dùng thanh công cụ để bôi đậm, tạo danh sách tiện ích, chèn link hình ảnh...
                  </p>
                </div>
              </div>
            </section>

            {/* Tiện ích */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-bold text-lg text-slate-800 flex items-center gap-3">
                  <span className="w-3 h-3 rounded-full bg-emerald-600"></span>
                  Tiện ích đi kèm
                </h4>
                <button
                  type="button"
                  onClick={() => setNewAmenityOpen(true)}
                  className="px-4 py-2 rounded-lg text-sm font-bold text-indigo-700 bg-indigo-50 border border-indigo-300 hover:bg-indigo-100 transition flex items-center gap-2"
                >
                  Thêm tiện ích mới
                </button>
              </div>

              {amenityOptions.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                  {amenityOptions.map((a) => {
                    const checked = createForm.AmenityIds.includes(a.amenityId);
                    return (
                      <label
                        key={a.amenityId}
                        className={`flex items-center gap-2.5 px-5 py-2.5 rounded-full border text-sm font-medium cursor-pointer transition-all ${checked
                            ? "bg-indigo-100 border-indigo-400 text-indigo-800 shadow-sm"
                            : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onToggleAmenityCreate(a.amenityId, e.target.checked)
                          }
                          className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                        />
                        {a.amenityName}
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-500 italic">Chưa có tiện ích nào. Nhấn nút bên trên để thêm!</p>
              )}
            </section>

            {/* Hình ảnh & Video */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-md p-6">
              <h4 className="font-bold text-lg text-slate-800 mb-4 flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-sky-600"></span>
                Hình ảnh & Video phòng (khuyến khích tải lên)
              </h4>

              <label className="block border-3 border-dashed border-indigo-300 rounded-2xl p-8 text-center hover:border-indigo-500 hover:bg-indigo-50/50 transition cursor-pointer group">
                <input
                  className="hidden"
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={(e) => onChangeCreateImages(e.target.files)}
                />
                <div className="text-indigo-600 font-bold text-lg group-hover:text-indigo-700">
                  Nhấp để tải lên nhiều ảnh/video
                </div>
                <p className="text-sm text-slate-600 mt-2">
                  Định dạng: JPG, PNG, MP4, MOV • Tối đa 20 tệp
                </p>
              </label>

              {/* Preview ảnh/video đã chọn */}
              {createForm.previewUrls.length > 0 && (
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {createForm.previewUrls.map((u, idx) => {
                    const file = createForm.Images[idx];
                    const isVideo = file?.type?.includes("video");
                    return (
                      <div
                        key={idx}
                        className="relative group rounded-xl overflow-hidden border-2 border-slate-200 shadow-md hover:shadow-xl transition"
                      >
                        {isVideo ? (
                          <video
                            src={u}
                            className="w-full h-40 object-cover"
                            controls
                          />
                        ) : (
                          <img
                            src={u}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-40 object-cover"
                          />
                        )}
                        <button
                          onClick={() => removeCreateMediaAt(idx)}
                          type="button"
                          className="absolute top-2 right-2 bg-black/70 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-600 transition opacity-0 group-hover:opacity-100"
                        >
                          Xóa
                        </button>
                        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                          {idx + 1}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </Modal>
      )}

      {/* ---------------- NEW AMENITY MODAL ---------------- */}
      {newAmenityOpen && (
        <Modal
          onClose={() => setNewAmenityOpen(false)}
          title="Create Amenity"
          size="sm"
          footer={
            <>
              <button
                onClick={() => setNewAmenityOpen(false)}
                className="px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateAmenity}
                disabled={newAmenityLoading}
                className="flex-1 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-md hover:shadow-lg transition-all disabled:opacity-60
                           bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
              >
                {newAmenityLoading ? "Saving…" : "Save"}
              </button>
            </>
          }
        >
          {newAmenityErr && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm whitespace-pre-line mb-3">
              {newAmenityErr}
            </div>
          )}

          <Field label="Amenity name">
            <input
              className={inputBase}
              value={newAmenityName}
              onChange={(e) => setNewAmenityName(e.target.value)}
            />
          </Field>
        </Modal>
      )}

      {/* ---------------- DETAIL / EDIT MODAL ---------------- */}
      {detailOpen && (
        <Modal
          onClose={closeDetail}
          title="Chi tiết & Chỉnh sửa phòng"
          size="lg"
          footer={
            <>
              <button
                onClick={closeDetail}
                type="button"
                className="px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Đóng
              </button>

              <button
                onClick={submitEdit}
                disabled={editSaving}
                className="flex-1 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-md hover:shadow-lg transition-all disabled:opacity-60
                           bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
              >
                {editSaving ? "Đang lưu thay đổi..." : "Lưu thay đổi"}
              </button>
            </>
          }
        >
          {detailLoading ? (
            <div className="flex items-center justify-center py-14">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
          ) : !detail ? (
            <div className="p-8 text-center text-slate-600">Không tìm thấy thông tin phòng</div>
          ) : (
            <div className="space-y-6">
              {/* ===== MEDIA VIEWER ===== */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-sky-600" />
                    Hình ảnh & Video phòng
                  </h4>
                  <div className="text-xs text-slate-500">
                    {mediaList.length} file(s)
                  </div>
                </div>

                {currentMedia ? (
                  <div className="relative rounded-2xl bg-slate-900 overflow-hidden">
                    {isVideoUrl(currentMedia.imageUrl) ? (
                      <video
                        src={currentMedia.imageUrl}
                        className="w-full max-h-[380px] object-contain"
                        controls
                      />
                    ) : (
                      <img
                        src={currentMedia.imageUrl}
                        alt=""
                        className="w-full max-h-[380px] object-contain"
                      />
                    )}

                    {mediaList.length > 1 && (
                      <>
                        <button
                          onClick={prevMedia}
                          className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/60 text-white px-3 py-1.5 rounded-xl hover:bg-black transition"
                        >
                          ‹
                        </button>
                        <button
                          onClick={nextMedia}
                          className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/60 text-white px-3 py-1.5 rounded-xl hover:bg-black transition"
                        >
                          ›
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-slate-500 text-center py-10 bg-slate-50 rounded-xl border border-slate-200">
                    Chưa có hình ảnh hoặc video
                  </div>
                )}

                {mediaList.length > 0 && (
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {mediaList.map((m, i) => (
                      <button
                        key={m.publicId || m.imageId || i}
                        onClick={() => setMediaIndex(i)}
                        className={`shrink-0 rounded-xl border overflow-hidden transition ${i === mediaIndex
                          ? "border-indigo-500 ring-2 ring-indigo-200"
                          : "border-slate-200 hover:border-indigo-300"
                          }`}
                      >
                        {isVideoUrl(m.imageUrl) ? (
                          <video
                            src={m.imageUrl}
                            className="w-24 h-16 object-cover"
                          />
                        ) : (
                          <img
                            src={m.imageUrl}
                            alt=""
                            className="w-24 h-16 object-cover"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {editErr && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm whitespace-pre-line">
                  {editErr}
                </div>
              )}

              {/* ===== BASIC INFO ===== */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <h4 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-600" />
                  Thông tin phòng
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Tên phòng / Mã phòng">
                    <input
                      className={inputBase}
                      value={editForm.RoomName}
                      onChange={(e) =>
                        setEditForm((s) => ({ ...s, RoomName: e.target.value }))
                      }
                    />
                  </Field>

                  <Field label="Giá thuê (₫/tháng)">
                    <input
                      className={inputBase}
                      type="number"
                      value={editForm.Price}
                      onChange={(e) =>
                        setEditForm((s) => ({ ...s, Price: e.target.value }))
                      }
                    />
                  </Field>

                  <Field label="Diện tích (m²)">
                    <input
                      className={inputBase}
                      type="number"
                      value={editForm.Area}
                      onChange={(e) =>
                        setEditForm((s) => ({ ...s, Area: e.target.value }))
                      }
                    />
                  </Field>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Mô tả chi tiết phòng ({editDescLen}/2000)
                    </label>
                    <div className="border border-slate-300 rounded-xl overflow-hidden bg-white">
                      <ReactQuill
                        theme="snow"
                        value={editForm.Description}
                        onChange={(v) =>
                          setEditForm((s) => ({ ...s, Description: v }))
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
                        style={{ minHeight: "160px" }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      Sử dụng toolbar để định dạng văn bản
                    </p>
                  </div>

                  {/* Status */}
                  <div className="md:col-span-2 flex flex-wrap items-center gap-5 pt-1">
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={editForm.IsActive}
                        onChange={(e) =>
                          setEditForm((s) => ({
                            ...s,
                            IsActive: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Đang hoạt động
                    </label>

                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={editForm.IsRent}
                        onChange={(e) =>
                          setEditForm((s) => ({
                            ...s,
                            IsRent: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Đã cho thuê
                    </label>
                  </div>
                </div>
              </section>

              {/* ===== AMENITIES ===== */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  Tiện ích đi kèm
                </h4>

                <div className="flex flex-wrap gap-2">
                  {amenityOptions.map((a) => {
                    const checked = editForm.AmenityIds.includes(a.amenityId);
                    return (
                      <label
                        key={a.amenityId}
                        className={`px-3 py-1.5 rounded-full border text-sm cursor-pointer transition flex items-center gap-2 ${checked
                          ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onToggleAmenityEdit(a.amenityId, e.target.checked)
                          }
                        />
                        {a.amenityName}
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* ===== CURRENT MEDIA DELETE ===== */}
              {!!editForm._currentImages?.length && (
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-600" />
                      Xóa ảnh/video hiện tại (tích vào để xóa)
                    </h4>
                    <div className="text-xs text-slate-500">
                      {editForm._currentImages.length} file(s)
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {editForm._currentImages.map((img) => {
                      const checked = editForm.ImagesToDelete.includes(img.publicId);
                      const isVid = isVideoUrl(img.imageUrl);

                      return (
                        <label
                          key={img.publicId}
                          className={`relative rounded-xl border overflow-hidden cursor-pointer group ${checked
                            ? "border-rose-400 ring-2 ring-rose-200"
                            : "border-slate-200 hover:border-indigo-300"
                            }`}
                        >
                          {isVid ? (
                            <video
                              src={img.imageUrl}
                              className="w-full h-28 object-cover"
                            />
                          ) : (
                            <img
                              src={img.imageUrl}
                              alt=""
                              className="w-full h-28 object-cover"
                            />
                          )}

                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition" />

                          <input
                            type="checkbox"
                            className="absolute top-2 left-2 w-4 h-4"
                            checked={checked}
                            onChange={(e) =>
                              toggleDeleteImage(img.publicId, e.target.checked)
                            }
                          />
                        </label>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* ===== ADD NEW MEDIA ===== */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-sky-600" />
                  Thêm ảnh/video mới
                </h4>

                <label className="block border-2 border-dashed border-slate-300 rounded-2xl p-5 text-center hover:border-indigo-400 hover:bg-indigo-50/40 transition cursor-pointer">
                  <input
                    className="hidden"
                    type="file"
                    multiple
                    accept="image/*,video/*"
                    onChange={(e) => onChangeEditImages(e.target.files)}
                  />
                  <div className="text-sm text-slate-700 font-medium">
                    Nhấp để tải lên nhiều ảnh/video
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    JPG, PNG, MP4, MOV • Tối đa 20 file
                  </div>
                </label>

                {editForm.NewPreviewUrls?.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                    {editForm.NewPreviewUrls.map((u, idx) => {
                      const file = editForm.Images[idx];
                      const isVid = isVideoFile(file);

                      return (
                        <div
                          key={u}
                          className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50"
                        >
                          {isVid ? (
                            <video
                              src={u}
                              className="w-full h-32 object-cover"
                              controls
                            />
                          ) : (
                            <img
                              src={u}
                              alt=""
                              className="w-full h-32 object-cover"
                            />
                          )}

                          <button
                            onClick={() => removeEditNewMediaAt(idx)}
                            type="button"
                            className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded-lg hover:bg-black transition"
                          >
                            Xóa
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </Modal>
      )}

      {/* quill + input style override */}
      <style>{`
  /* Quill editor style */
  .ql-container.ql-snow { 
    border: none; 
    font-size: .875rem; 
  }
  .ql-toolbar.ql-snow {
    border: none;
    border-bottom: 1px solid #e2e8f0;
    background: #f8fafc;
  }
  .ql-editor { 
    min-height: 160px; 
    padding: 12px 16px; 
  }
  .ql-editor.ql-blank::before { 
    color: #94a3b8; 
    font-style: normal; 
  }

  .label{
    display:block;
    font-size:0.875rem;
    font-weight:600;
    color:#334155;
    margin-bottom:0.35rem;
  }

  /* Prose để hiển thị HTML đẹp trong list */
  .prose :where(p):not(:where([class~="not-prose"] *)) {
    margin-top: 0;
    margin-bottom: 0.5rem;
  }
  .prose :where(ul, ol):not(:where([class~="not-prose"] *)) {
    margin-top: 0;
    margin-bottom: 0.5rem;
    padding-left: 1.2rem;
  }
  .prose :where(li):not(:where([class~="not-prose"] *)) {
    margin-top: 0.25rem;
    margin-bottom: 0.25rem;
  }
  .prose :where(strong):not(:where([class~="not-prose"] *)) {
    font-weight: 600;
    color: #1e293b;
  }
  .prose :where(h1, h2, h3):not(:where([class~="not-prose"] *)) {
    font-weight: 700;
    color: #0f172a;
    margin-top: 0.5rem;
    margin-bottom: 0.5rem;
    line-height: 1.3;
  }
  .prose :where(h1):not(:where([class~="not-prose"] *)) { font-size: 1.125rem; }
  .prose :where(h2):not(:where([class~="not-prose"] *)) { font-size: 1rem; }
  .prose :where(h3):not(:where([class~="not-prose"] *)) { font-size: 0.875rem; }
  
  /* Line clamp cho description */
  .line-clamp-4 {
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
  }
`}</style>
    </main>
  );
}

/* ---------------- small UI components ---------------- */

function Modal({ title, onClose, children, footer, size = "md" }) {
  const maxW =
    size === "sm"
      ? "max-w-md"
      : size === "lg"
        ? "max-w-4xl"
        : "max-w-2xl";

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-3 sm:p-4">
      <div
        className={`bg-white rounded-2xl shadow-2xl w-full ${maxW} max-h-[92vh] flex flex-col overflow-hidden`}
      >
        {/* Header fixed */}
        <div className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Body scroll */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
          {children}
        </div>

        {/* Footer fixed */}
        {footer && (
          <div className="shrink-0 bg-white border-t border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function StatCard({ icon, title, value, color }) {
  const colorClasses = {
    blue: "from-blue-500 to-cyan-500",
    green: "from-green-500 to-emerald-500",
    amber: "from-amber-500 to-orange-500",
    red: "from-red-500 to-rose-500",
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-5 sm:p-6 hover:shadow-xl transition-all">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-slate-800">{value}</p>
        </div>
        <div
          className={`p-3 sm:p-4 bg-gradient-to-br ${colorClasses[color]} rounded-2xl shadow-lg`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

/* ---------------- icons ---------------- */

function RoomIcon() {
  return (
    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M3 10l9-7 9 7v9a2 2 0 01-2 2h-4v-6H9v6H5a2 2 0 01-2-2v-9z" />
    </svg>
  );
}
function RoomListIcon() {
  return (
    <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}
function FilterIcon() {
  return (
    <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M3 4h18l-7 8v6l-4 2v-8L3 4z" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  );
}
function ListIcon() {
  return (
    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}
function KeyIcon() {
  return (
    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M15 7a4 4 0 11-8 0 4 4 0 018 0zM7 7v10l4-2 4 2V7" />
    </svg>
  );
}
function CheckCircleIcon() {
  return (
    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M10 9v6m4-6v6M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function EmptyIcon() {
  return (
    <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M8 10h.01M12 10h.01M16 10h.01M9 16h6m2 5H7a2 2 0 01-2-2V7a2 2 0 012-2h2l1-2h4l1 2h2a2 2 0 012 2v12a2 2 0 01-2 2z" />
    </svg>
  );
}

/* ---------------- class helpers ---------------- */

const inputBase =
  "w-full border border-slate-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all bg-white";
