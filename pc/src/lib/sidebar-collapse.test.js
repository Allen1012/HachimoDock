import test from "node:test";
import assert from "node:assert/strict";
import {
  SIDEBAR_COLLAPSED_STORAGE_KEY,
  collapsedAfterWidthChange,
  initialSidebarCollapsed,
  isSidebarToggleShortcut,
  loadSidebarChoice,
  saveSidebarChoice,
} from "./sidebar-collapse.js";

function memoryStorage() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), map };
}

test("the saved choice survives a restart and wins over the window width", () => {
  const storage = memoryStorage();
  assert.equal(loadSidebarChoice(storage), null);
  assert.equal(initialSidebarCollapsed(null, true), true);
  assert.equal(initialSidebarCollapsed(null, false), false);
  saveSidebarChoice(true, storage);
  assert.equal(storage.map.get(SIDEBAR_COLLAPSED_STORAGE_KEY), "1");
  assert.equal(initialSidebarCollapsed(loadSidebarChoice(storage), false), true);
  saveSidebarChoice(false, storage);
  assert.equal(initialSidebarCollapsed(loadSidebarChoice(storage), true), false);
  assert.equal(loadSidebarChoice({ getItem() { throw new Error("blocked"); } }), null);
});

test("width changes apply once when crossing the breakpoint", () => {
  assert.equal(collapsedAfterWidthChange(false, false, true), true);
  assert.equal(collapsedAfterWidthChange(true, true, false), false);
  // A manual expand while narrow stays until the window crosses again.
  assert.equal(collapsedAfterWidthChange(false, true, true), false);
  assert.equal(collapsedAfterWidthChange(true, false, false), true);
});

test("the toggle shortcut is Cmd+\\ on macOS and Ctrl+\\ elsewhere, never while typing", () => {
  const key = (extra) => ({ key: "\\", code: "Backslash", target: { tagName: "BODY" }, ...extra });
  assert.equal(isSidebarToggleShortcut(key({ metaKey: true }), true), true);
  assert.equal(isSidebarToggleShortcut(key({ ctrlKey: true }), true), false);
  assert.equal(isSidebarToggleShortcut(key({ ctrlKey: true }), false), true);
  assert.equal(isSidebarToggleShortcut(key({ metaKey: true }), false), false);
  assert.equal(isSidebarToggleShortcut(key({ metaKey: true, shiftKey: true }), true), false);
  assert.equal(isSidebarToggleShortcut(key({ metaKey: true, repeat: true }), true), false);
  assert.equal(isSidebarToggleShortcut(key({ metaKey: true, isComposing: true }), true), false);
  assert.equal(isSidebarToggleShortcut(key({ metaKey: true, target: { tagName: "INPUT" } }), true), false);
  assert.equal(isSidebarToggleShortcut(key({ metaKey: true, target: { tagName: "DIV", isContentEditable: true } }), true), false);
  assert.equal(isSidebarToggleShortcut({ key: "a", metaKey: true, target: { tagName: "BODY" } }, true), false);
});
