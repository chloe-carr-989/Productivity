import test from "node:test";
import assert from "node:assert/strict";
import { moveTopLevelTaskById, normalizeSubtasks } from "./taskTreeUtils.js";

test("duplicate top-level IDs make ID-based nesting ambiguous", () => {
  const list = [
    { id: "dup", text: "Parent A", children: [] },
    { id: "dup", text: "Parent B", children: [] },
  ];

  const moved = moveTopLevelTaskById(list, "dup", "dup", "into");

  assert.equal(moved, list);
  assert.deepEqual(moved, list);
});

test("normalizeSubtasks repairs duplicate IDs across the tree", () => {
  const list = [
    {
      id: "dup",
      text: "Parent A",
      children: [{ id: "dup", text: "Child A1", children: [] }],
    },
    { id: "dup", text: "Parent B", children: [] },
  ];

  const normalized = normalizeSubtasks(list);
  const ids = [
    normalized[0].id,
    normalized[0].children[0].id,
    normalized[1].id,
  ];

  assert.equal(new Set(ids).size, ids.length);
  assert.equal(normalized[0].text, "Parent A");
  assert.equal(normalized[1].text, "Parent B");
  assert.equal(normalized[0].children[0].text, "Child A1");
});
