
import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  optimizeDeps: {
    exclude: ["lucide-react"],
  },

  server: {
  host: "0.0.0.0",
  allowedHosts: [
    "vendbaze.com",
    ".vendbaze.com",
  ],
},

  plugins: [
    vinext(),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
