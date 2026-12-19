"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  assessAttempt,
  isAttemptInput,
  type Attempt,
  type AttemptInput,
  type Locale,
} from "@/lib/learning";

type Storage = "loading" | "cloud" | "device" | "offline" | "memory";
type Cache = { attempts: Attempt[]; synced: string[] };
const KEY = "bond.notebookv1";
const Context = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
  attempts: Attempt[];
  storage: Storage;
  ready: boolean;
  pending: number;
  save: (input: AttemptInput) => Promise<Attempt>;
  sync: () => Promise<void>;
  erase: () => Promise<boolean>;
  message: string;
} | null>(null);
function clean(value: unknown): Attempt[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isAttemptInput)
    .filter(
      (a) =>
        typeof (a as Attempt).createdAt === "string" &&
        Number.isFinite(Date.parse((a as Attempt).createdAt)),
    )
    .slice(0, 500)
    .map((a) => assessAttempt(a, new Date((a as Attempt).createdAt)));
}
function merge(local: Attempt[], remote: Attempt[]) {
  return [...new Map([...local, ...remote].map((a) => [a.id, a])).values()]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 500);
}

export function LearningProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLanguage] = useState<Locale>("en");
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [storage, setStorage] = useState<Storage>("loading");
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(0);
  const [message, setMessage] = useState("");
  const cache = useRef<Cache>({ attempts: [], synced: [] });
  const deviceAvailable = useRef(true);
  const syncing = useRef(false);
  const commit = useCallback((next: Cache) => {
    cache.current = next;
    setAttempts(next.attempts);
    setPending(next.attempts.filter((a) => !next.synced.includes(a.id)).length);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      deviceAvailable.current = true;
    } catch {
      deviceAvailable.current = false;
      setStorage("memory");
      setMessage(
        "Device storage is unavailable. Export your notebook before leaving.",
      );
    }
  }, []);
  const sync = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    try {
      const response = await fetch("/api/progress", {
        cache: "no-store",
        signal: AbortSignal.timeout(14000),
      });
      if (!response.ok) throw new Error("Unavailable");
      const data = await response.json();
      const remote = clean(data.attempts);
      let next: Cache = {
        attempts: merge(cache.current.attempts, remote),
        // Only the current server session can confirm which entries are synced.
        synced: remote.map((a) => a.id),
      };
      commit(next);
      setStorage(
        data.storage === "cloud"
          ? "cloud"
          : deviceAvailable.current
            ? "device"
            : "memory",
      );
      if (data.storage === "cloud") {
        for (const attempt of next.attempts.filter(
          (a) => !next.synced.includes(a.id),
        )) {
          const saved = await fetch("/api/progress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(attempt),
            signal: AbortSignal.timeout(14000),
          });
          if (!saved.ok) throw new Error("Unavailable");
          const result = await saved.json();
          next = {
            attempts: merge(cache.current.attempts, clean([result.attempt])),
            synced: [...new Set([...cache.current.synced, attempt.id])],
          };
          commit(next);
        }
      }
      if (deviceAvailable.current) setMessage("");
    } catch {
      setStorage(deviceAvailable.current ? "offline" : "memory");
      setMessage(
        deviceAvailable.current
          ? "Cloud connection unavailable. Your notebook is kept on this device."
          : "Cloud and device storage are unavailable. Export your notebook before leaving this session.",
      );
    } finally {
      syncing.current = false;
      setReady(true);
    }
  }, [commit]);
  useEffect(() => {
    try {
      const language = localStorage.getItem("bond.locale");
      if (language === "vi") setLanguage("vi");
      const stored = JSON.parse(localStorage.getItem(KEY) || "{}");
      const valid = clean(stored.attempts);
      commit({
        attempts: valid,
        synced: Array.isArray(stored.synced)
          ? stored.synced.filter(
              (id: unknown) =>
                typeof id === "string" && valid.some((a) => a.id === id),
            )
          : [],
      });
    } catch {
      setMessage(
        "Could not read the saved notebook. You can start a new experiment.",
      );
    }
    void sync();
    const online = () => void sync();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [commit, sync]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const setLocale = (value: Locale) => {
    setLanguage(value);
    try {
      localStorage.setItem("bond.locale", value);
    } catch {
      /* preference remains in memory */
    }
  };
  async function save(input: AttemptInput) {
    const local = assessAttempt(input);
    commit({
      attempts: merge(cache.current.attempts, [local]),
      synced: cache.current.synced,
    });
    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(14000),
      });
      if (!response.ok) throw new Error("Unavailable");
      const data = await response.json();
      const saved = clean([data.attempt])[0] || local;
      commit({
        attempts: merge(cache.current.attempts, [saved]),
        synced:
          data.storage === "cloud"
            ? [...new Set([...cache.current.synced, saved.id])]
            : cache.current.synced,
      });
      setStorage(
        data.storage === "cloud"
          ? "cloud"
          : deviceAvailable.current
            ? "device"
            : "memory",
      );
      return saved;
    } catch {
      setStorage(deviceAvailable.current ? "offline" : "memory");
      setMessage(
        deviceAvailable.current
          ? "Cloud save unavailable. Your entry is saved on this device and will retry when you reconnect."
          : "Cloud and device storage are unavailable. Your entry is in this session only; please export your notebook",
      );
      return local;
    }
  }
  async function erase() {
    if (syncing.current) {
      setMessage(
        "Wait for notebook synchronization to finish before deleting.",
      );
      return false;
    }
    try {
      const response = await fetch("/api/progress", {
        method: "DELETE",
        signal: AbortSignal.timeout(14000),
      });
      if (!response.ok) throw new Error("Unavailable");
      commit({ attempts: [], synced: [] });
      setMessage("");
      return true;
    } catch {
      setMessage(
        "Could not delete cloud entries. Reconnect and try again; your notebook is unchanged.",
      );
      return false;
    }
  }
  return (
    <Context.Provider
      value={{
        locale,
        setLocale,
        attempts,
        storage,
        ready,
        pending,
        save,
        sync,
        erase,
        message,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useLearning() {
  const context = useContext(Context);
  if (!context) throw new Error("LearningProvider is required");
  return context;
}
