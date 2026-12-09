let hideTimer: number | undefined;

export function showToast(message: string) {
	const toast = document.getElementById("toast");
	const announcement = document.getElementById("toast-status");
	const text = toast?.querySelector("[data-toast-message]");
	if (!toast || !announcement || !text) return;

	window.clearTimeout(hideTimer);
	text.textContent = message;
	announcement.textContent = `Solicitud enviada. ${message}`;
	toast.setAttribute("data-visible", "");
	hideTimer = window.setTimeout(() => {
		toast.removeAttribute("data-visible");
		announcement.textContent = "";
	}, 7000);
}
