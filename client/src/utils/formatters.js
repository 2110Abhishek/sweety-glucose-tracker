export const TIME_SLOT_OPTIONS = [
  { value: "MORNING_FASTING", label: "Morning (fasting)" },
  { value: "AFTER_BREAKFAST", label: "After breakfast" },
  { value: "AFTER_LUNCH", label: "After lunch" },
  { value: "AFTER_DINNER", label: "After dinner" },
];

const SLOT_LABELS = Object.fromEntries(
  TIME_SLOT_OPTIONS.map((option) => [option.value, option.label])
);

export function getSlotLabel(slot) {
  return SLOT_LABELS[slot] || slot;
}

export function formatGlucoseValue(value) {
  if (value === null || value === undefined) {
    return "—";
  }
  return `${value} mg/dl`;
}

export function extractApiError(error, fallbackMessage = "Something went wrong.") {
  const data = error?.response?.data;
  const message = data?.message || error?.message || fallbackMessage;
  const fieldErrors = {};

  if (Array.isArray(data?.errors)) {
    for (const item of data.errors) {
      if (item?.field && item?.message && !fieldErrors[item.field]) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  return { message, fieldErrors };
}

