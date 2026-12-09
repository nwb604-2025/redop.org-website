import { showToast } from "./toast";

const form = document.querySelector<HTMLFormElement>("#contact-form");
const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
const label = submit?.querySelector("[data-submit-label]");
const formStatus = document.getElementById("contact-form-status");

if (form && submit && label && formStatus) {
	submit.disabled = false;
	form.addEventListener("submit", async (event) => {
		event.preventDefault();
		if (submit.disabled) return;

		const body = JSON.stringify(Object.fromEntries(new FormData(form)));
		submit.disabled = true;
		form.setAttribute("aria-busy", "true");
		label.textContent = "Enviando…";
		formStatus.textContent = "";

		let message =
			"No pudimos enviar tu solicitud. Intenta de nuevo o escríbenos por correo.";
		try {
			const response = await fetch(form.action, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body,
				signal: AbortSignal.timeout(15_000),
			});
			const result: unknown = await response.json();
			if (
				result &&
				typeof result === "object" &&
				"message" in result &&
				typeof result.message === "string"
			) {
				if (response.ok) {
					form.reset();
					showToast(result.message);
					return;
				}
				message = result.message;
			}
		} catch {
			// Keep the entered values and show the retry message.
		} finally {
			form.removeAttribute("aria-busy");
			submit.disabled = false;
			label.textContent = "Enviar solicitud";
		}
		formStatus.textContent = message;
	});
}
