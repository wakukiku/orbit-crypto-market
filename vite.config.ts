import vinext from "vinext";
import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";

const cloudflareConfig = {
  name: "orbit-crypto-market",
  main: "./worker/index.ts",
  compatibility_date: "2026-05-22",
  
};

export default defineConfig({
  server: {
    host: "127.0.0.1",
    port: 3001,
  },
    plugins: [
      vinext(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        config: cloudflareConfig,
      }),
    ],
});
