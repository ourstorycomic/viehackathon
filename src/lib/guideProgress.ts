export type GuideOutcome = "completed" | "skipped";
export interface GuideProgress {
  outcome: GuideOutcome;
  finishedAt: number;
}
export interface GuideStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export const GUIDE_STORAGE_PREFIX = "simlab:onboarding:v1:";
export const guideProgressKey = (person: string, guide: string) =>
  `${GUIDE_STORAGE_PREFIX}${encodeURIComponent(person)}:${encodeURIComponent(guide)}`;

export function readGuideProgress(
  storage: GuideStorage,
  person: string,
  guide: string,
): GuideProgress | null {
  try {
    const value = storage.getItem(guideProgressKey(person, guide));
    if (!value) return null;
    const record = JSON.parse(value);
    return record &&
      (record.outcome === "completed" || record.outcome === "skipped") &&
      Number.isFinite(record.finishedAt)
      ? { outcome: record.outcome, finishedAt: record.finishedAt }
      : null;
  } catch {
    return null;
  }
}
export function finishGuide(
  storage: GuideStorage,
  person: string,
  guide: string,
  outcome: GuideOutcome,
  at = Date.now(),
): GuideProgress {
  const record = { outcome, finishedAt: at };
  try {
    storage.setItem(guideProgressKey(person, guide), JSON.stringify(record));
  } catch {
    /* In-memory fallback is kept by the provider. */
  }
  return record;
}
export function migrateLegacyGuides(
  storage: GuideStorage,
  person: string,
): void {
  try {
    const ownerKey = `${GUIDE_STORAGE_PREFIX}legacy-biology-owner`;
    if (storage.getItem("simlab-biology-tour") === "1") {
      if (!storage.getItem(ownerKey)) storage.setItem(ownerKey, person);
      if (storage.getItem(ownerKey) === person) {
        for (const id of ["biology-cell", "biology-human", "biology-organs"])
          if (!readGuideProgress(storage, person, id))
            finishGuide(storage, person, id, "skipped");
      }
    }
    const oldChemistry = JSON.parse(
      storage.getItem("simlab_walkthrough_done") || "{}",
    );
    if (
      oldChemistry?.[person] === true &&
      !readGuideProgress(storage, person, "chemistry")
    )
      finishGuide(storage, person, "chemistry", "completed");
  } catch {
    /* Older or unavailable storage must not block the application. */
  }
}
