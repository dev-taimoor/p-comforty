// TODO: standard Vite React config + "@" path alias -> src, and dev server
// proxy of /api -> http://localhost:4000 so client can call relative /api
// paths without CORS friction in dev.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
});
