export const contact = {
	email: "contacto@redop.org",
	whatsappDisplay: "+00 000 000 0000",
	provisional: true,
};

export const contactLimits = { nombre: 100, correo: 254, mensaje: 3000 };

export const contactServices = {
	videovigilancia: "Videovigilancia",
	redes: "Seguridad de redes",
	instalaciones: "Instalaciones y acabados",
	"asistente-ia": "Asistente de ventas con IA",
	otro: "Otro / Aún no estoy seguro",
};

export function contactHref(service: keyof typeof contactServices) {
	return `/?servicio=${service}#contacto`;
}
