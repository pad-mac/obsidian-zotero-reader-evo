/**
 * ZotFlow Evo: a PDF view in a tab that is not shown.
 *
 * Obsidian hides a background tab with `display: none`, so the PDF view's
 * frame has no size. A resize reaching it then (the note strip shown, hidden
 * or resized — the plugin tells every open reader — or a window resize) made
 * pdf.js fit the pages to a width of nothing: a negative zoom, which it never
 * left, with every page "in view" at once and all of them drawn when the tab
 * came back (a long book: a frozen Obsidian). And a reader that resumed from
 * Zotero's suspension (`setSuspended(false)`) while its tab was in the
 * background drew nothing, and nothing asked it to when the tab came back:
 * blank pages until a scroll.
 *
 * So: a resize is not passed on to pdf.js while the view has no size, and
 * when it has one again the pages are fitted again (fit modes) and what is
 * in sight is drawn. A zoom that is not above 0 is mended the same way.
 */

const FIT_MODES = ["auto", "page-fit", "page-width", "page-actual"];

/** Whether pdf.js's scrolling area has no size (a hidden tab). */
export function hasNoSize(container) {
	return !container || container.clientWidth <= 0 || container.clientHeight <= 0;
}

/**
 * What to do when the view's size changed: nothing, or fit and draw
 * (`fit`: the zoom value to set again, or null to keep the zoom).
 * Exported for the tests.
 */
export function onSizeChange({ noSize, wasHidden, scale, scaleValue }) {
	if (noSize) return { action: "none", wasHidden: true };
	const broken = !(scale > 0);
	if (!wasHidden && !broken) return { action: "none", wasHidden: false };
	let fit = null;
	if (FIT_MODES.includes(scaleValue)) fit = scaleValue;
	else if (broken) fit = "page-width";
	return { action: "draw", fit, wasHidden: false };
}

/** Installs the guard on a PDF view's frame (pdf-view.js, once its window is there). */
export function guardHiddenPdfView(view) {
	const win = view?._iframeWindow;
	if (!win || win.__zfEvoHiddenGuard) return;
	const container = win.document.getElementById("viewerContainer");
	if (!container) return;
	win.__zfEvoHiddenGuard = true;
	let wasHidden = hasNoSize(container);

	// Every refit goes through pdf.js's event bus ("resize": the window's,
	// the sidebar's); a listener on the window cannot come before pdf.js's.
	const wrapBus = () => {
		const bus = win.PDFViewerApplication?.eventBus;
		if (!bus || bus.__zfEvoHiddenGuard) return;
		bus.__zfEvoHiddenGuard = true;
		const busDispatch = bus.dispatch;
		bus.dispatch = function dispatch(name, ...rest) {
			if (name === "resize" && hasNoSize(container)) {
				wasHidden = true;
				return undefined;
			}
			return busDispatch.call(this, name, ...rest);
		};
	};
	wrapBus();
	win.PDFViewerApplication?.initializedPromise?.then(wrapBus, () => {});

	const observer = new win.ResizeObserver(() => {
		const viewer = win.PDFViewerApplication?.pdfViewer;
		const next = onSizeChange({
			noSize: hasNoSize(container),
			wasHidden,
			scale: viewer?.currentScale,
			scaleValue: viewer?.currentScaleValue,
		});
		wasHidden = next.wasHidden;
		if (next.action !== "draw" || !viewer?.pdfDocument) return;
		try {
			if (next.fit) viewer.currentScaleValue = next.fit;
			// pdf.js does nothing for a zoom it already has; draw what is in sight.
			viewer.update();
		}
		catch (e) {
			console.warn("[ZotFlow Evo] Could not draw the pages again:", e);
		}
	});
	observer.observe(container);
}
