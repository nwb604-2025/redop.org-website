import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { handleContactRequest } from "../../lib/contact-request";

export const prerender = false;

export const POST: APIRoute = ({ request }) =>
	handleContactRequest(
		request,
		env as Parameters<typeof handleContactRequest>[1],
		fetch,
	);
