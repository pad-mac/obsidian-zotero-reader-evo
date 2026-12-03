/**
 * ZotFlow Evo: the page number beside the strip, clicked, becomes a field
 * to jump to a page. Typed as Zotero's toolbar field takes it: a page label
 * ("xii", "123") where the document has one, else the page's number.
 * Enter jumps (a step back to here stays possible); Escape or leaving the
 * field puts the number back.
 */

/** What a typed page is: the text to navigate to, or null for nothing. */
export function pageJumpTarget(text) {
	const value = String(text ?? "").trim();
	return value ? value : null;
}

/**
 * Turns `el` (showing the page) into a field for a page. `current`: the text
 * the field starts with; `onGo(value)` jumps; `onEnd()` after the field went.
 * Returns false when it is already one.
 */
export function editPageNumber(el, { current, onGo, onEnd }) {
	if (!el || el.querySelector("input")) return false;
	const doc = el.ownerDocument;
	const shown = [...el.childNodes];
	const input = doc.createElement("input");
	input.className = "zf-evo-page-input";
	input.type = "text";
	input.inputMode = "numeric";
	input.spellcheck = false;
	input.value = current ?? "";
	input.setAttribute("aria-label", "Go to page");
	input.size = Math.max(3, String(current ?? "").length + 1);
	el.classList.add("is-editing");
	el.replaceChildren(input);
	input.focus();
	input.select();

	let ended = false;
	const end = () => {
		if (ended) return;
		ended = true;
		el.classList.remove("is-editing");
		el.replaceChildren(...shown);
		onEnd?.();
	};
	input.addEventListener("keydown", (event) => {
		event.stopPropagation();
		if (event.key === "Enter") {
			event.preventDefault();
			const target = pageJumpTarget(input.value);
			end();
			if (target) onGo(target);
		}
		else if (event.key === "Escape") {
			event.preventDefault();
			end();
		}
	});
	input.addEventListener("input", () => {
		input.size = Math.max(3, input.value.length + 1);
	});
	input.addEventListener("blur", end);
	return true;
}
