/* Start-Stop-Knopf im Autostil als Absende-Button des Kontaktformulars.
   Wortspiel: "Engin" (Vorname) und "Engine". Goldene Fassung, glänzend schwarze Taste,
   Schriftzug unten im Bogen. Status-LED: aus, bereit (grün), Zündung (orange blinkend). */
export default function EngineButton({ ready = false, sending = false, label, status }) {
  const mode = sending ? "ign" : ready ? "ready" : "off";
  return (
    <div className="flex flex-col items-center gap-3 pt-2">
      <div className="engine-bezel">
        <button type="submit" disabled={sending} aria-label={label} className={`engine-btn engine-${mode}`}>
          <svg viewBox="0 0 120 120" className="engine-svg" aria-hidden="true">
            <defs><path id="engine-arc" d="M 26 66 A 34 34 0 0 0 94 66" /></defs>
            <text x="60" y="52" textAnchor="middle" className="engine-main">START</text>
            <text x="60" y="70" textAnchor="middle" className="engine-main">STOP</text>
            <text className="engine-arc"><textPath href="#engine-arc" startOffset="50%" textAnchor="middle">ENGIN(E)</textPath></text>
          </svg>
          <span className="engine-led" />
        </button>
      </div>
      <p className="font-mono text-[11px] uppercase tracking-label text-mist" aria-live="polite">{status}</p>
    </div>
  );
}
