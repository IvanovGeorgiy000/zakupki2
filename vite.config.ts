import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const API_TARGET = "https://api.custom.g-309.ru";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: API_TARGET,
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
