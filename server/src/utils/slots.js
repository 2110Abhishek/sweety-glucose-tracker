const TIME_SLOTS = [
  "MORNING_FASTING",
  "AFTER_BREAKFAST",
  "AFTER_LUNCH",
  "AFTER_DINNER",
];

const SLOT_LABELS = {
  MORNING_FASTING: "Morning (fasting)",
  AFTER_BREAKFAST: "After breakfast",
  AFTER_LUNCH: "After lunch",
  AFTER_DINNER: "After dinner",
};

function getSlotLabel(slot) {
  return SLOT_LABELS[slot] || slot;
}

function formatDuplicateSlotMessage(slot) {
  const label = getSlotLabel(slot);
  const article = /^[aeiou]/i.test(label) ? "an" : "a";
  return `You already have ${article} ${label} reading for this date.`;
}

module.exports = {
  TIME_SLOTS,
  SLOT_LABELS,
  getSlotLabel,
  formatDuplicateSlotMessage,
};

