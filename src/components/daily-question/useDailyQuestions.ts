"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  dailyProgressKey,
  emptyProgress,
  getStudyDate,
  mergeProgress,
  getDailyQuestions,
  parseProgress,
  readDailyProgress,
  recordAnswer,
  saveDailyProgress,
  shiftDate,
  type DailyProgress,
} from "@/lib/dailyQuestions";

// The parent keys this component by person so account switches discard in-memory answers.
export function useDailyQuestions(person: string) {
  const [today, setToday] = useState<string | null>(null);
  const [progress, setProgress] = useState<DailyProgress>(emptyProgress);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const progressRef = useRef(progress);

  const refresh = useCallback(() => {
    const date = getStudyDate();
    let merged = progressRef.current;
    try {
      merged = mergeProgress(
        merged,
        readDailyProgress(window.localStorage, person),
      );
    } catch {
      setStorageUnavailable(true);
    }
    if (!merged.seed || !merged.forms?.[date]) {
      merged = { ...merged, seed: merged.seed || crypto.randomUUID() };
      merged.forms = {
        ...merged.forms,
        [date]: getDailyQuestions(date, merged).map((question) => question.id),
      };
      try {
        saveDailyProgress(window.localStorage, person, merged);
      } catch {
        setStorageUnavailable(true);
      }
    }
    progressRef.current = merged;
    setProgress(merged);
    setToday(date);
  }, [person]);

  useEffect(() => {
    refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== dailyProgressKey(person)) return;
      const incoming = parseProgress(event.newValue);
      const merged = mergeProgress(progressRef.current, incoming);
      progressRef.current = merged;
      setProgress(merged);
      setToday(getStudyDate());
      // Restore answers from this tab if another open tab wrote an older snapshot.
      const hasMissingAnswers = Object.entries(merged.days).some(
        ([date, answers]) =>
          Object.keys(answers).some(
            (id) => incoming.days[date]?.[id] === undefined,
          ),
      );
      const hasMissingCompletions = merged.completedDays?.some(
        (date) => !incoming.completedDays?.includes(date),
      );
      if (hasMissingAnswers || hasMissingCompletions) {
        try {
          saveDailyProgress(window.localStorage, person, merged);
          setStorageUnavailable(false);
        } catch {
          setStorageUnavailable(true);
        }
      }
    };
    const interval = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh, person]);

  useEffect(() => {
    if (!today) return;
    const nextMidnight = Date.parse(`${shiftDate(today, 1)}T00:00:00+07:00`);
    const timer = window.setTimeout(
      refresh,
      Math.max(1, nextMidnight - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [today, refresh]);

  const submitAnswer = useCallback(
    (date: string, questionId: string, choice: number) => {
      if (date !== getStudyDate()) {
        refresh();
        setAnnouncement(
          "A new study day has started. Today's quiz has been refreshed.",
        );
        return;
      }
      let latest = progressRef.current;
      try {
        latest = mergeProgress(
          latest,
          readDailyProgress(window.localStorage, person),
        );
      } catch {
        setStorageUnavailable(true);
      }
      const updated = recordAnswer(latest, date, questionId, choice);
      progressRef.current = updated;
      setProgress(updated);
      try {
        saveDailyProgress(window.localStorage, person, updated);
        setStorageUnavailable(false);
      } catch {
        setStorageUnavailable(true);
      }
    },
    [refresh, person],
  );

  return { today, progress, storageUnavailable, announcement, submitAnswer };
}
