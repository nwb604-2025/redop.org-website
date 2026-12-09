import { contact, contactLimits, contactServices } from "../data/contact.ts";

interface ContactEnv {
	RESEND_API_KEY?: string;
	CONTACT_RATE_LIMITER?: {
		limit(options: { key: string }): Promise<{ success: boolean }>;
	};
}

const maxBodyBytes = 24 * 1024;
const unavailable =
	"No pudimos enviar tu solicitud. Intenta de nuevo o escríbenos por correo.";

function reply(status: number, message: string) {
	return Response.json(
		{ message },
		{
			status,
			headers: {
				"Cache-Control": "no-store",
				...(status === 429 ? { "Retry-After": "60" } : {}),
			},
		},
	);
}

async function readBody(body: ReadableStream<Uint8Array>) {
	const reader = body.getReader();
	const decoder = new TextDecoder();
	let size = 0;
	let text = "";
	try {
		for (;;) {
			const { done, value } = await reader.read();
			if (done) return text + decoder.decode();
			size += value.byteLength;
			if (size > maxBodyBytes) {
				await reader.cancel();
				return null;
			}
			text += decoder.decode(value, { stream: true });
		}
	} finally {
		reader.releaseLock();
	}
}

export async function handleContactRequest(
	request: Request,
	env: ContactEnv,
	send: typeof fetch,
) {
	const origin = request.headers.get("Origin");
	if (origin && origin !== new URL(request.url).origin) {
		return reply(403, "Envía la solicitud desde el sitio de REDOPS.");
	}
	if (
		request.headers.get("Content-Type")?.split(";")[0]?.trim() !==
			"application/json" ||
		!request.body
	) {
		return reply(415, "Formato de solicitud no válido.");
	}
	if (!env.RESEND_API_KEY || !env.CONTACT_RATE_LIMITER)
		return reply(503, unavailable);

	try {
		const { success } = await env.CONTACT_RATE_LIMITER.limit({
			key: request.headers.get("CF-Connecting-IP") ?? "sin-ip",
		});
		if (!success)
			return reply(
				429,
				"Has enviado varias solicitudes. Espera un minuto e inténtalo de nuevo.",
			);
	} catch {
		return reply(503, unavailable);
	}

	let data: unknown;
	try {
		const body = await readBody(request.body);
		if (body === null) return reply(413, "La solicitud es demasiado larga.");
		data = JSON.parse(body);
	} catch {
		return reply(400, "No pudimos leer tu solicitud.");
	}
	if (!data || typeof data !== "object")
		return reply(400, "Revisa los datos del formulario.");
	const fields = data as Record<string, unknown>;
	const field = (name: string) =>
		typeof fields[name] === "string" ? fields[name].trim() : "";
	const nombre = field("nombre");
	const correo = field("correo");
	const servicio = field("servicio");
	const mensaje = field("mensaje");
	if (!nombre || nombre.length > contactLimits.nombre)
		return reply(400, "Revisa el nombre ingresado.");
	if (
		correo.length > contactLimits.correo ||
		!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(correo)
	)
		return reply(400, "Ingresa un correo electrónico válido.");
	if (!Object.hasOwn(contactServices, servicio))
		return reply(400, "Selecciona un servicio de la lista.");
	if (!mensaje || mensaje.length > contactLimits.mensaje)
		return reply(400, "Revisa la descripción de tu proyecto.");

	const serviceName = contactServices[servicio as keyof typeof contactServices];
	try {
		const response = await send("https://api.resend.com/emails", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${env.RESEND_API_KEY}`,
				"Content-Type": "application/json",
			},
			signal: AbortSignal.timeout(10_000),
			body: JSON.stringify({
				from: "REDOPS <formulario-web@redop.org>",
				to: [contact.email],
				reply_to: correo,
				subject: `Nueva solicitud de cotización · ${serviceName}`,
				text: `Nombre: ${nombre}\nCorreo: ${correo}\nServicio: ${serviceName}\n\n${mensaje}`,
			}),
		});
		if (!response.ok) return reply(502, unavailable);
		return reply(
			200,
			"Recibimos tu solicitud. Te responderemos al correo que ingresaste.",
		);
	} catch {
		return reply(502, unavailable);
	}
}
