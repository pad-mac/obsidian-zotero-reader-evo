// ZotFlow Evo: src/evo/hidden-view-guard.js — what a PDF view does when its size changes.
import test from "node:test";
import assert from "node:assert/strict";
import { hasNoSize, onSizeChange } from "../../src/evo/hidden-view-guard.js";

test("no size: nothing, and remembered", () => {
	assert.deepEqual(onSizeChange({ noSize: true, wasHidden: false, scale: 1, scaleValue: "page-width" }), { action: "none", wasHidden: true });
	assert.equal(hasNoSize({ clientWidth: 0, clientHeight: 500 }), true);
	assert.equal(hasNoSize({ clientWidth: 300, clientHeight: 500 }), false);
	assert.equal(hasNoSize(null), true);
});

test("shown again: fitted again (a fit mode) and drawn", () => {
	assert.deepEqual(onSizeChange({ noSize: false, wasHidden: true, scale: 1.2, scaleValue: "page-width" }), { action: "draw", fit: "page-width", wasHidden: false });
	// A zoom of its own is kept, the pages drawn.
	assert.deepEqual(onSizeChange({ noSize: false, wasHidden: true, scale: 1.5, scaleValue: "1.5" }), { action: "draw", fit: null, wasHidden: false });
});

test("a zoom at or below 0 is mended even when not hidden before", () => {
	assert.deepEqual(onSizeChange({ noSize: false, wasHidden: false, scale: -0.05, scaleValue: "page-width" }), { action: "draw", fit: "page-width", wasHidden: false });
	assert.deepEqual(onSizeChange({ noSize: false, wasHidden: false, scale: -0.05, scaleValue: "-0.05" }), { action: "draw", fit: "page-width", wasHidden: false });
});

test("an ordinary resize of a shown view is left to pdf.js", () => {
	assert.deepEqual(onSizeChange({ noSize: false, wasHidden: false, scale: 1, scaleValue: "page-width" }), { action: "none", wasHidden: false });
});
