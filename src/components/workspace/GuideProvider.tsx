"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { HelpCircle } from "lucide-react";
import { Tour } from "../Tour";
import { getCurrentUser, onDataChange } from "@/lib/storage";
import {
  finishGuide,
  GUIDE_STORAGE_PREFIX,
  guideProgressKey,
  migrateLegacyGuides,
  readGuideProgress,
  type GuideOutcome,
} from "@/lib/guideProgress";
import type { WorkspaceGuideDefinition } from "@/lib/guideCatalog";

const GuideContext = createContext({
  register: (_guide: WorkspaceGuideDefinition) => () => {},
  open: () => {},
  isOpen: false,
});

export function GuideProvider({ children }: { children: React.ReactNode }) {
  const registry = useRef<{ token: symbol; guide: WorkspaceGuideDefinition }[]>(
    [],
  );
  const [active, setActive] = useState<WorkspaceGuideDefinition | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  const [show, setShow] = useState<{
    guide: WorkspaceGuideDefinition;
    person: string;
  } | null>(null);
  const handled = useRef(new Set<string>());
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const update = () => {
      const id = getCurrentUser()?.id || "guest";
      try {
        migrateLegacyGuides(window.localStorage, id);
      } catch {}
      setPerson(id);
    };
    update();
    const off = onDataChange(update);
    const storage = (event: StorageEvent) => {
      if (event.key?.startsWith(GUIDE_STORAGE_PREFIX))
        setRevision((value) => value + 1);
    };
    window.addEventListener("storage", storage);
    return () => {
      off();
      window.removeEventListener("storage", storage);
    };
  }, []);
  const register = useCallback((guide: WorkspaceGuideDefinition) => {
    const token = Symbol(guide.id);
    registry.current.push({ token, guide });
    setActive(guide);
    return () => {
      registry.current = registry.current.filter(
        (entry) => entry.token !== token,
      );
      setActive(registry.current.at(-1)?.guide || null);
    };
  }, []);
  useEffect(() => {
    setShow(null);
    if (!active || !person) return;
    const key = guideProgressKey(person, active.id);
    let stored = false;
    try {
      stored = !!readGuideProgress(window.localStorage, person, active.id);
    } catch {}
    if (stored || handled.current.has(key) || active.auto === false) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let started = false;
    const ready = () => {
      if (started || handled.current.has(key)) return;
      try {
        if (readGuideProgress(window.localStorage, person, active.id)) return;
      } catch {}
      const anchor = document.querySelector(
        active.readyTarget || active.steps[0].target,
      );
      const loading = document.querySelector('[data-guide-loading="true"]');
      if (
        anchor?.getClientRects().length &&
        !loading &&
        !document.querySelector("dialog[open]") &&
        document.visibilityState === "visible"
      ) {
        started = true;
        observer.disconnect();
        if (timer !== null) clearTimeout(timer);
        timer = null;
        setShow({ guide: active, person });
      }
    };
    // Live sensor/readout updates must not postpone first-use help forever.
    const schedule = (delay = 250) => {
      if (timer !== null) return;
      timer = setTimeout(() => {
        timer = null;
        ready();
      }, delay);
    };
    const observer = new MutationObserver(() => schedule());
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-guide-loading"],
    });
    schedule(650);
    document.addEventListener("visibilitychange", ready);
    return () => {
      observer.disconnect();
      if (timer !== null) clearTimeout(timer);
      document.removeEventListener("visibilitychange", ready);
    };
  }, [active, person, revision]);
  const open = useCallback(() => {
    if (active && person) setShow({ guide: active, person });
  }, [active, person]);
  const finish = (outcome: GuideOutcome) => {
    if (!show) return;
    handled.current.add(guideProgressKey(show.person, show.guide.id));
    try {
      finishGuide(window.localStorage, show.person, show.guide.id, outcome);
    } catch {}
    setShow(null);
  };
  return (
    <GuideContext.Provider value={{ register, open, isOpen: !!show }}>
      {children}
      {show && (
        <Tour
          key={`${show.person}:${show.guide.id}`}
          steps={show.guide.steps}
          isOpen
          onClose={finish}
        />
      )}
    </GuideContext.Provider>
  );
}
export function WorkspaceGuide({
  guide,
}: {
  guide: WorkspaceGuideDefinition | null;
}) {
  const { register } = useContext(GuideContext);
  useEffect(() => (guide ? register(guide) : undefined), [guide, register]);
  return null;
}
export function GuideButton({
  className = "ui-button",
}: {
  className?: string;
}) {
  const { open } = useContext(GuideContext);
  return (
    <button
      type="button"
      className={className}
      onClick={open}
      aria-label="Hướng dẫn"
    >
      <HelpCircle size={16} />
      <span>Hướng dẫn</span>
    </button>
  );
}
export function useOpenGuide() {
  return useContext(GuideContext).open;
}
export function useGuideIsOpen() {
  return useContext(GuideContext).isOpen;
}
