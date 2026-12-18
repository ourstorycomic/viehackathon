"use client";

import { useEffect, useRef } from "react";
import { driver, type Driver } from "driver.js";
import type { GuideOutcome } from "@/lib/guideProgress";
import "driver.js/dist/driver.css";
import "./workspace/Guides.css";

export type TourStep = {
  target: string;
  title: string;
  description: string;
  illustration?: "choose" | "observe" | "record" | "phone";
};

interface TourProps {
  steps: TourStep[];
  isOpen: boolean;
  onClose: (outcome: GuideOutcome) => void;
}

export function Tour({ steps, isOpen, onClose }: TourProps) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    let instance: Driver | undefined;
    let outcome: GuideOutcome = "skipped";
    const focusBefore =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !instance?.isActive()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      outcome = "skipped";
      instance.destroy();
    };
    window.addEventListener("keydown", escape, true);
    const timer = window.setTimeout(() => {
      const visibleSteps = steps.filter((step) => {
        const element = document.querySelector(step.target);
        return (
          element &&
          element.getClientRects().length > 0 &&
          getComputedStyle(element).visibility !== "hidden"
        );
      });
      if (!visibleSteps.length) return;
      instance = driver({
        animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        showProgress: true,
        progressText: "Bước {{current}} / {{total}}",
        nextBtnText: "Tiếp tục",
        prevBtnText: "Quay lại",
        doneBtnText: "Hoàn thành",
        closeBtnLabel: "Bỏ qua hướng dẫn",
        popoverClass: "simlab-guide",
        overlayOpacity: 0.32,
        stagePadding: 5,
        stageRadius: 5,
        disableActiveInteraction: true,
        allowKeyboardControl: true,
        onNextClick: () => {
          if (instance?.hasNextStep()) instance.moveNext();
          else {
            outcome = "completed";
            instance?.destroy();
          }
        },
        onDoneClick: () => {
          outcome = "completed";
          instance?.destroy();
        },
        onCloseClick: () => {
          outcome = "skipped";
          instance?.destroy();
        },
        onDestroyed: () => {
          if (cancelled) return;
          closeRef.current(outcome);
          if (focusBefore?.isConnected)
            focusBefore.focus({ preventScroll: true });
        },
        onPopoverRender: (popover) => {
          const skip = document.createElement("button");
          skip.type = "button";
          skip.className = "guide-skip";
          skip.textContent = "Bỏ qua";
          skip.addEventListener("click", () => {
            outcome = "skipped";
            instance?.destroy();
          });
          popover.footer.prepend(skip);
        },
        steps: visibleSteps.map((step) => ({
          element: step.target,
          popover: {
            title: escapeHtml(step.title),
            side: "bottom",
            align: "start",
            description: `<svg class="guide-drawing" viewBox="0 0 132 78" aria-hidden="true">${drawings[step.illustration || "choose"]}</svg><p>${escapeHtml(step.description)}</p>`,
          },
        })),
      });
      instance.drive();
    }, 50);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("keydown", escape, true);
      instance?.destroy();
    };
  }, [isOpen, steps]);
  return null;
}

const drawings = {
  choose:
    '<rect x="12" y="9" width="108" height="58" rx="5"/><path d="M45 9v58M20 23h17M20 34h17M20 45h17"/><rect x="53" y="19" width="27" height="19" rx="3" class="guide-drawing-selected"/><rect x="86" y="19" width="25" height="19" rx="3"/><path d="m76 38 12 5-5 3 4 7-4 2-4-7-4 3z"/>',
  observe:
    '<ellipse cx="66" cy="38" rx="23" ry="25"/><ellipse cx="66" cy="38" rx="10" ry="25"/><path d="M43 38h46M47 24h38M47 52h38M25 44c-5-20 17-36 35-35M107 32c5 20-17 36-35 35M53 4l7 5-6 6M79 61l-7 6 6 6"/><circle cx="82" cy="25" r="5" class="guide-drawing-selected"/>',
  record:
    '<rect x="28" y="10" width="76" height="59" rx="4"/><path d="M39 22h54M39 33h24M39 44h24M39 55h24M74 35l5 5 12-13M74 53l5 5 12-13"/><path d="M49 10V5h34v5"/>',
  phone:
    '<rect x="49" y="7" width="34" height="61" rx="5"/><path d="M60 13h12M58 60h16M33 26l-9 11 9 11M99 26l9 11-9 11"/><rect x="56" y="23" width="20" height="23" rx="2" class="guide-drawing-selected"/>',
};
const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
