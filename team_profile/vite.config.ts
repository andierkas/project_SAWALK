import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [react()],

    resolve: {
        dedupe: ["react", "react-dom", "react-router", "react-router-dom"],
    },

    server: {
        fs: {
            allow: [fileURLToPath(new URL("..", import.meta.url))],
        },
    },
});
