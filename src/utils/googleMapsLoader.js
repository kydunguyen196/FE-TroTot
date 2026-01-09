// src/utils/googleMapsLoader.js
// Preload Google Maps script khi app khởi động

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "AIzaSyCqXS5wFjjA-scim81HpWsFA4xMyrhXArE";

let googleMapsScriptPromise = null;

/**
 * Load Google Maps script - có thể gọi từ bất kỳ đâu
 * Script chỉ load 1 lần, các lần gọi sau sẽ trả về cùng promise
 */
export function loadGoogleMapsScript() {
  if (typeof window === "undefined") return Promise.reject("No window");
  
  // Nếu đã load rồi, trả về resolved promise
  if (window.google && window.google.maps) {
    return Promise.resolve();
  }
  
  // Nếu đang load, trả về promise hiện tại
  if (googleMapsScriptPromise) {
    return googleMapsScriptPromise;
  }
  
  // Tạo promise mới để load script
  googleMapsScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places&loading=async`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      // Đợi thêm một chút để đảm bảo Google Maps đã sẵn sàng
      setTimeout(() => {
        if (window.google && window.google.maps) {
          resolve();
        } else {
          reject(new Error("Google Maps API loaded but not ready"));
        }
      }, 100);
    };
    script.onerror = (e) => {
      googleMapsScriptPromise = null; // Reset để có thể thử lại
      reject(new Error("Failed to load Google Maps script"));
    };
    document.head.appendChild(script);
  });
  
  return googleMapsScriptPromise;
}

/**
 * Preload Google Maps script ngay khi app khởi động
 * Gọi function này trong main.jsx hoặc App.jsx
 */
export function preloadGoogleMaps() {
  // Chỉ preload nếu chưa có
  if (typeof window !== "undefined" && !window.google) {
    // Load trong background, không block UI
    loadGoogleMapsScript().catch((err) => {
      console.warn("[Google Maps Preload] Failed to preload:", err);
    });
  }
}

