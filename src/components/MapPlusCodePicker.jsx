// src/components/MapPlusCodePicker.jsx
import { useEffect, useRef, useState } from "react";
import { loadGoogleMapsScript } from "../utils/googleMapsLoader";

/**
 * MapPlusCodePicker
 * - Search + click map để chọn vị trí
 * - Tự động tính Plus Code và trả về parent qua onChange
 *
 * props:
 *  - value: string (plus code hiện tại, ví dụ từ DB)
 *  - onChange: (newPlusCode: string) => void
 */
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "AIzaSyCqXS5wFjjA-scim81HpWsFA4xMyrhXArE";
const DEFAULT_PLUSCODE = "2G5P+Q4R Thạch Thất, Hà Nội, Việt Nam";

export default function MapPlusCodePicker({
  value,
  onChange,
  height = "320px",
}) {
  const mapRef = useRef(null);
  const searchInputRef = useRef(null);

  const [loading, setLoading] = useState(true);

  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const geocoderRef = useRef(null);
  const autocompleteRef = useRef(null);

  // sync value từ ngoài vào (không hiển thị ra UI, chỉ giữ để init)
  useEffect(() => {
    // không cần làm gì thêm cho UI
  }, [value]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        setLoading(true);
        await loadGoogleMapsScript();
        if (cancelled) return;

        const google = window.google;
        
        // Kiểm tra Google Maps đã load đầy đủ chưa
        if (!google || !google.maps || !google.maps.Geocoder) {
          console.error("[MapPlusCodePicker] Google Maps API chưa load đầy đủ");
          setLoading(false);
          return;
        }

        // khởi tạo map trong div mapRef (KHÔNG render child React trong đó)
        geocoderRef.current = new google.maps.Geocoder();
        const map = new google.maps.Map(mapRef.current, {
          center: { lat: 21.033, lng: 105.525 },
          zoom: 12,
        });
        mapInstanceRef.current = map;

        const marker = new google.maps.Marker({
          map,
          draggable: false,
        });
        markerRef.current = marker;

        // Autocomplete search input
        if (searchInputRef.current && google.maps.places && google.maps.places.Autocomplete) {
          const autocomplete = new google.maps.places.Autocomplete(
            searchInputRef.current,
            {
              fields: [
                "geometry",
                "formatted_address",
                "name",
                "place_id",
                "plus_code",
              ],
              types: ["geocode", "establishment"],
            }
          );
          autocompleteRef.current = autocomplete;

          autocomplete.addListener("place_changed", async () => {
            const place = autocomplete.getPlace();
            if (!place || !place.geometry) return;
            await handlePlace(place);
          });
        }

        // Click trên map
        map.addListener("click", async (ev) => {
          const lat = ev.latLng.lat();
          const lng = ev.latLng.lng();
          marker.setPosition(ev.latLng);
          map.panTo(ev.latLng);

          const pc = await safeFetchPlusCode(lat, lng);
          if (onChange) onChange(pc || "");
        });

        // Load vị trí ban đầu
        if (value && value.trim()) {
          await loadInitialPlusCode(value, true);
        } else {
          await loadInitialPlusCode(DEFAULT_PLUSCODE, false);
        }
      } catch (e) {
        // Chỉ log error nếu không phải do Google Maps chưa load
        if (!e.message || !e.message.includes("Google Maps API chưa load")) {
          console.error("Init MapPlusCodePicker error:", e);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadInitialPlusCode(code, showMarker) {
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
          code
        )}&key=${API_KEY}`
      );
      const data = await res.json();
      if (data.status === "OK" && data.results && data.results[0]) {
        const loc = data.results[0].geometry.location;
        const map = mapInstanceRef.current;
        const marker = markerRef.current;
        if (!map || !marker) return;

        map.setCenter(loc);
        map.setZoom(16);
        if (showMarker) marker.setPosition(loc);

        const pc =
          data.plus_code?.compound_code ||
          data.plus_code?.global_code ||
          code;

        if (showMarker && onChange) {
          onChange(pc || "");
        }
      }
    } catch (err) {
      console.error("loadInitialPlusCode error", err);
    }
  }

  async function handlePlace(place) {
    const map = mapInstanceRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const loc = place.geometry.location;
    marker.setPosition(loc);
    map.panTo(loc);
    map.setZoom(16);

    let pc = "";
    if (place.plus_code) {
      pc =
        place.plus_code.compound_code || place.plus_code.global_code || "";
    }
    if (!pc) {
      pc = await safeFetchPlusCode(loc.lat(), loc.lng());
    }

    if (onChange) onChange(pc || "");
  }

  async function safeFetchPlusCode(lat, lng) {
    try {
      return await fetchPlusCode(lat, lng);
    } catch (e) {
      console.warn("safeFetchPlusCode failed", e);
      return "";
    }
  }

  async function fetchPlusCode(lat, lng) {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${API_KEY}`;
    const res = await fetch(url);
    if (!res.ok)
      throw new Error("Geocoding web service lỗi: " + res.status);
    const data = await res.json();
    if (data.plus_code) {
      if (data.plus_code.compound_code) return data.plus_code.compound_code;
      if (data.plus_code.global_code) return data.plus_code.global_code;
    }
    if (
      data.results &&
      data.results[0] &&
      data.results[0].plus_code
    ) {
      const p = data.results[0].plus_code;
      return p.compound_code || p.global_code || "";
    }
    return encodeOpenLocationCode(lat, lng);
  }

  function encodeOpenLocationCode(latitude, longitude) {
    const la = latitude.toFixed(2);
    const lo = longitude.toFixed(2);
    return `PLUSCODE-APPX:${la},${lo}`;
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2 items-center">
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Nhập địa chỉ hoặc tên địa điểm..."
          className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      </div>

      {/* Container: mapRef là div rỗng, overlay loading là div khác */}
      <div
        className="relative w-full rounded-xl border border-slate-200 overflow-hidden"
        style={{ height }}
      >
        <div ref={mapRef} className="absolute inset-0" />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60 text-sm text-slate-500">
            Đang tải bản đồ...
          </div>
        )}
      </div>
    </div>
  );
}
