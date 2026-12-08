// @ts-check

import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
	site: "https://www.redop.org",
	adapter: cloudflare({ imageService: "compile" }),
	session: false,

	vite: {
		plugins: [tailwindcss()],
	},

	integrations: [react()],
});
