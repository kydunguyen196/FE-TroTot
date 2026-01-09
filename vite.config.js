// vite.config.js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

export default defineConfig({
  plugins: [react(), basicSsl()],
  server: {
    https: true,
    proxy: {
      // Route cụ thể phải đặt trước route tổng quát
      // Exclude /api/payment/payment-return khỏi proxy để React Router có thể bắt
      "^/api/payment/payment-return": {
        target: "https://localhost:5001",
        changeOrigin: true,
        secure: false,
        // Điều hướng: nếu là browser điều hướng (Accept: text/html) -> trả index.html cho SPA.
        // Nếu là XHR/fetch (application/json, */*) -> KHÔNG bypass để proxy về backend xử lý lưu DB.
        bypass: (req, res) => {
          const accept = req.headers && req.headers.accept;
          if (accept && accept.includes("text/html")) {
            return "/index.html";
          }
          // return undefined -> tiếp tục proxy (gọi backend)
          return;
        },
      },
      "/api": {
        target: "https://localhost:5001",
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
