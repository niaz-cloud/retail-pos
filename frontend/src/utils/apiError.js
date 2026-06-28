const parseStructuredMessage = (message) => {
  if (typeof message !== "string") {
    return null;
  }

  const trimmed = message.trim();

  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
    return null;
  }

  try {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      return null;
    }

    const messages = parsed
      .map((item) => {
        const label = Array.isArray(item?.path) && item.path.length ? item.path.join(".") : "Field";
        const detail = item?.message ?? "Invalid value";
        return `${label}: ${detail}`;
      })
      .filter(Boolean);

    return messages.length ? messages.join(" ") : null;
  } catch {
    return null;
  }
};

export function getApiErrorMessage(error, fallback = "Something went wrong.") {
  if (error?.response?.data?.message) {
    return parseStructuredMessage(error.response.data.message) ?? error.response.data.message;
  }

  if (error?.message) {
    return error.message;
  }

  return fallback;
}
