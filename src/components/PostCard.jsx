// src/components/PostCard.jsx
import { Link } from "react-router-dom";
import { useMemo, useState } from "react";

export default function PostCard({ post }) {
  const { title } = post;

  const rooms = Array.isArray(post.rooms) ? post.rooms : [];

  // Chọn phòng có giá rẻ nhất (nếu có)
  const pricedRooms = rooms.filter((r) => typeof r.price === "number");
  const cheapestRoom =
    pricedRooms.length > 0
      ? pricedRooms.reduce((min, r) =>
          min == null || r.price < min.price ? r : min
        )
      : null;

  // Phòng "chính" để lấy ảnh/địa chỉ
  const mainRoom = cheapestRoom || rooms[0] || null;

  const price = mainRoom?.price ?? post.price ?? null;
  const formattedPrice =
    price != null ? `${price.toLocaleString("vi-VN")} ₫` : null;

  const address = useMemo(() => {
    if (mainRoom) {
      return [mainRoom.propertyName, mainRoom.propertyStreet]
        .filter(Boolean)
        .join(" • ");
    }
    return post.address || "";
  }, [mainRoom, post.address]);

  // Lấy tất cả ảnh từ các phòng
  const allImages = [];
  rooms.forEach((room) => {
    if (room.images && Array.isArray(room.images)) {
      room.images.forEach((img) => {
        if (img.imageUrl) allImages.push(img.imageUrl);
      });
    }
  });
  const displayImages = allImages.slice(0, 4);

  const area = mainRoom?.area ?? null;
  const totalRooms = rooms.length;

  // ===== POST DESCRIPTION (NOT ROOM DESCRIPTION) =====
  const plainText = post.descriptionPlain || "";      // text sạch
  const snippet = post.descriptionSnippet || plainText; // đã cắt sẵn
  const isLong = plainText.length > snippet.length + 10;

  const [expanded, setExpanded] = useState(false);

  // ===== Poster info từ POST =====
  const posterName =
    post.accountName ||
    post.landlord?.name ||
    "Người đăng";

  const phoneNumber =
    post.landlord?.phoneNumber ||
    post.landlord?.PhoneNumber ||
    "";

  const postedTime = post.publishDate
    ? new Date(post.publishDate).toLocaleDateString("vi-VN")
    : post.createAt
    ? new Date(post.createAt).toLocaleDateString("vi-VN")
    : "Vừa đăng";

  // Mock rating tạm (nếu chưa có API rate)
  const rating = 5;
  const reviewCount = 12;

  return (
    <Link to={`/posts/${post.postId}`} className="block">
      <article className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden group">
        <div className="flex flex-col md:flex-row">
          {/* Image Grid */}
          <div className="md:w-80 shrink-0 relative">
            {displayImages.length > 0 ? (
              <div className="grid grid-cols-2 gap-1 h-64 md:h-full">
                {displayImages.slice(0, 4).map((img, idx) => (
                  <div key={idx} className="relative overflow-hidden">
                    <img
                      src={img}
                      alt={`${title} - Ảnh ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      loading="lazy"
                    />
                    {idx === 3 && allImages.length > 4 && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-bold">
                        +{allImages.length - 4}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-64 md:h-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                <ImagePlaceholder />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 p-6 flex flex-col min-w-0">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="text-xl font-bold text-slate-900 line-clamp-2 group-hover:text-indigo-600 transition-colors mb-2">
                  {title || "Untitled post"}
                </h3>

                {/* Rating */}
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex items-center">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} active={i < rating} />
                    ))}
                  </div>
                  <span className="text-sm text-slate-600">
                    {rating} ({reviewCount} đánh giá)
                  </span>
                </div>
              </div>

              {/* Price Badge */}
              {formattedPrice && (
                <div className="shrink-0">
                  <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-2 rounded-xl font-bold text-lg shadow-md text-center leading-tight">
                    {formattedPrice}
                    <span className="text-sm font-normal block">/tháng</span>
                  </div>
                </div>
              )}
            </div>

            {/* Details */}
            <div className="flex flex-wrap items-center gap-4 mb-3 text-sm text-slate-600">
              {area != null && (
                <span className="flex items-center gap-1.5">
                  <AreaIcon />
                  {area} m²
                </span>
              )}
              {totalRooms > 0 && (
                <span className="flex items-center gap-1.5">
                  <RoomIcon />
                  {totalRooms} phòng
                </span>
              )}
              {address && (
                <span className="flex items-center gap-1.5 min-w-0">
                  <LocationIcon />
                  <span className="line-clamp-1">{address}</span>
                </span>
              )}
            </div>

            {/* Description (POST) */}
            {plainText && (
              <div className="text-sm text-slate-700 mb-4">
                <p className={expanded ? "" : "line-clamp-3"}>
                  {expanded ? plainText : snippet}
                </p>

                {isLong && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setExpanded((v) => !v);
                    }}
                    className="mt-1 text-indigo-600 hover:text-indigo-700 text-xs font-semibold"
                  >
                    {expanded ? "Thu gọn" : "Xem thêm"}
                  </button>
                )}
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-auto">
              {/* Poster Info */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {posterName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {posterName}
                  </p>
                  <p className="text-xs text-slate-500">{postedTime}</p>
                </div>
              </div>

              {/* Contact Button */}
              {phoneNumber ? (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.href = `tel:${phoneNumber}`;
                  }}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-semibold text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-2 shrink-0"
                >
                  <PhoneIcon />
                  {phoneNumber}
                </button>
              ) : (
                <span className="text-xs text-slate-400 italic">
                  Chưa có SĐT
                </span>
              )}
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}

/* ===== Icons ===== */

function Star({ active }) {
  return (
    <svg
      className={`w-4 h-4 ${active ? "text-yellow-400" : "text-slate-300"}`}
      fill="currentColor"
      viewBox="0 0 20 20"
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
    </svg>
  );
}

function LocationIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
    </svg>
  );
}

function AreaIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/>
    </svg>
  );
}

function RoomIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
    </svg>
  );
}

function ImagePlaceholder() {
  return (
    <svg className="w-16 h-16 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );
}
