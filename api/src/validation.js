function validateTaskInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Request body must be an object." };
  }

  if (typeof input.title !== "string" || input.title.trim().length === 0) {
    return { error: "Title is required." };
  }

  const title = input.title.trim();
  if (title.length > 200) {
    return { error: "Title must be 200 characters or fewer." };
  }

  if (input.dueAt === undefined || input.dueAt === null || input.dueAt === "") {
    return { value: { title, dueAt: null } };
  }

  if (typeof input.dueAt !== "string" || Number.isNaN(Date.parse(input.dueAt))) {
    return { error: "Due date must be a valid date string." };
  }

  return { value: { title, dueAt: new Date(input.dueAt).toISOString() } };
}

module.exports = { validateTaskInput };
