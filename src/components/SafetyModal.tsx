"use client";

import { useEffect } from "react";

export type SafetyWarning = "hazard" | "corrosive" | "toxic" | "flammable";

const LABELS: Record<SafetyWarning, string> = {
  hazard: "hazard",
  corrosive: "corrosive",
  toxic: "toxic",
  flammable: "flammable",
};

export default function SafetyModal({
  open,
  chemicalName,
  warnings,
  onClose,
  onAccept,
}: {
  open: boolean;
  chemicalName: string;
  warnings: SafetyWarning[];
  onClose: () => void;
  onAccept: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="safety-modal" role="dialog" aria-modal="true" aria-label="Safety check">
      <button type="button" className="safety-backdrop" aria-label="Close safety check" onClick={onClose} />
      <div className="safety-card">
        <header>
          <p>Safety check</p>
          <h2>{chemicalName} needs care before it goes in the vessel.</h2>
        </header>
        <ul>
          {warnings.map((warning) => (
            <li key={warning}>{LABELS[warning]}</li>
          ))}
        </ul>
        <p>
          Wear gloves and eye protection. Keep the bench ventilated. Do not taste or touch the chemical.
        </p>
        <div className="safety-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" onClick={onAccept}>
            I understand, continue
          </button>
        </div>
      </div>
    </div>
  );
}
