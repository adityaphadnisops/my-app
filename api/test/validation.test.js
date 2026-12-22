const test = require("node:test");
const assert = require("node:assert/strict");
const { validateTaskInput } = require("../src/validation");

test("trims a valid title and accepts an optional due date", () => {
  const result = validateTaskInput({ title: "  Read a chapter  " });
  assert.deepEqual(result, { value: { title: "Read a chapter", dueAt: null } });
});

test("normalizes a valid due date", () => {
  const result = validateTaskInput({
    title: "Plan the week",
    dueAt: "2030-01-02T03:04:05.000Z"
  });
  assert.equal(result.value.dueAt, "2030-01-02T03:04:05.000Z");
});

test("rejects empty or oversized titles and invalid dates", () => {
  assert.match(validateTaskInput({ title: "  " }).error, /required/);
  assert.match(validateTaskInput({ title: "x".repeat(201) }).error, /200 characters/);
  assert.match(validateTaskInput({ title: "Task", dueAt: "not-a-date" }).error, /valid date/);
});
