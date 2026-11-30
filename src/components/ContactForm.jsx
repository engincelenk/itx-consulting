import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import EngineButton from "./EngineButton.jsx";
import { contactForm } from "../data/profile.js";
import { useLang } from "../i18n.jsx";

/* Contact form without a visible address. Messages go to FormSubmit by default; set
   contactForm.endpoints in data/profile.js to use the webhosting script instead. Freelance
   requests also get an automatic confirmation email from that script. */
const endpoints = () => (contactForm.endpoints && contactForm.endpoints.length ? contactForm.endpoints : [`https://formsubmit.co/ajax/${contactForm.alias || [contactForm.user, contactForm.domain].join("@")}`]);

const T = {
  en: { name: "Name", email: "Your email", company: "Company (optional)", message: "Message", send: "Start the Engin(e) (send message)", sending: "Sending…", eOff: "Engin off", eReady: "Ready to start", eIgn: "Ignition…",
    ok: "Engin is running. Thank you, your message has been sent and I will get back to you soon.", confirmSent: "You will receive a confirmation by email.", err: "Sending failed. Please try again later or write via LinkedIn.",
    slow: "The security check is taking longer than usual.", retry: "Try again", slowTip: "Tip: disable ad or script blockers and VPN for this page, or write via LinkedIn.",
    captcha: "Please wait for the security check to finish.", captchaFail: "The security check failed. Please reload the page and try again, or write via LinkedIn.",
    tech: "Technical note", rate: "Too many messages in a short time. Please try again in a little while or write via LinkedIn.",
    activate: "The contact form is being set up right now. Please try again in a few hours or write via LinkedIn.",
    consent: "I agree that my details are used to answer my request.", privacy: "Privacy", required: "Please fill in the marked fields and confirm the consent.", fName: "Please enter your name.", fEmail: "Please enter a valid email address.", fMessage: "No key, no start: Engin needs a message.", fConsent: "Please confirm the consent.",
    subject: `New message via ${location.hostname}` },
  de: { name: "Name", email: "Ihre E-Mail", company: "Unternehmen (optional)", message: "Nachricht", send: "Start the Engin(e) (Nachricht senden)", sending: "Wird gesendet…", eOff: "Engin aus", eReady: "Bereit zum Start", eIgn: "Zündung…",
    ok: "Engin läuft. Vielen Dank, Ihre Nachricht ist angekommen, ich melde mich zeitnah.", confirmSent: "Sie erhalten eine Bestätigung per E-Mail.", err: "Senden fehlgeschlagen. Bitte später erneut versuchen oder über LinkedIn schreiben.",
    slow: "Die Sicherheitsprüfung dauert länger als üblich.", retry: "Erneut versuchen", slowTip: "Tipp: Werbe- oder Skript-Blocker und VPN für diese Seite ausschalten, oder über LinkedIn schreiben.",
    captcha: "Bitte kurz warten, bis die Sicherheitsprüfung abgeschlossen ist.", captchaFail: "Die Sicherheitsprüfung ist fehlgeschlagen. Bitte Seite neu laden und erneut versuchen oder über LinkedIn schreiben.",
    tech: "Technischer Hinweis", rate: "Zu viele Nachrichten in kurzer Zeit. Bitte in einer Weile erneut versuchen oder über LinkedIn schreiben.",
    activate: "Das Kontaktformular wird gerade eingerichtet. Bitte in einigen Stunden erneut versuchen oder über LinkedIn schreiben.",
    consent: "Ich bin einverstanden, dass meine Angaben zur Beantwortung meiner Anfrage verwendet werden.", privacy: "Datenschutz", required: "Bitte die markierten Felder ausfüllen und die Einwilligung bestätigen.", fName: "Bitte Namen angeben.", fEmail: "Bitte eine gültige E-Mail-Adresse angeben.", fMessage: "Ohne Schlüssel kein Start: Engin braucht eine Nachricht.", fConsent: "Bitte die Einwilligung bestätigen.",
    subject: `Neue Nachricht über ${location.hostname}` }
};

/* Cloudflare Turnstile (Bot-Schutz). Aktiv, sobald contactForm.turnstileSiteKey gesetzt ist. Das Skript wird erst beim Anzeigen des Formulars geladen. */
let tsLoader;
const loadTurnstile = () => tsLoader || (tsLoader = new Promise((res, rej) => {
  if (window.turnstile) return res(window.turnstile);
  const sc = document.createElement("script");
  sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  sc.async = true; sc.onload = () => res(window.turnstile); sc.onerror = () => { tsLoader = null; rej(new Error("turnstile")); };
  document.head.appendChild(sc);
}));

export default function ContactForm({ initialMessage = "", subject, source = "portfolio" }) {
  const { lang } = useLang();
  const t = T[lang];
  const [f, setF] = useState({ name: "", email: "", company: "", message: initialMessage, consent: false, hp: "" });
  const [state, setState] = useState("idle");
  const [hint, setHint] = useState("");
  const [detail, setDetail] = useState("");
  const [errs, setErrs] = useState({});
  const [tsKey, setTsKey] = useState(0);
  const [tsSlow, setTsSlow] = useState(false);   // Sicherheitsprüfung hängt (kein Token nach 12 s oder Fehler)
  const dirty = useRef(false);   // Nachricht von Hand geändert: Vorschlag aus dem Konfigurator überschreibt sie nicht mehr
  const okRef = useRef(null), formRef = useRef(null), tsBox = useRef(null), tsId = useRef(null), tsToken = useRef("");
  const siteKey = contactForm.turnstileSiteKey || "";
  useEffect(() => {
    if (!siteKey || state === "ok" || !tsBox.current) return;
    let gone = false;
    setTsSlow(false);
    const slowTimer = setTimeout(() => { if (!tsToken.current) setTsSlow(true); }, 12000);
    loadTurnstile().then(ts => {
      if (gone || !tsBox.current) return;
      tsId.current = ts.render(tsBox.current, { sitekey: siteKey, language: lang, theme: "auto", callback: tk => { tsToken.current = tk; setTsSlow(false); }, "expired-callback": () => { tsToken.current = ""; }, "error-callback": () => { tsToken.current = ""; setTsSlow(true); } });
    }).catch(() => { if (!gone) setTsSlow(true); });
    return () => { gone = true; clearTimeout(slowTimer); try { if (tsId.current != null) window.turnstile?.remove(tsId.current); } catch (e) {} tsId.current = null; tsToken.current = ""; };
  }, [siteKey, state === "ok", lang, tsKey]);
  const retryTs = () => { tsToken.current = ""; setTsSlow(false); try { if (tsId.current != null) { window.turnstile?.reset(tsId.current); setTimeout(() => { if (!tsToken.current) setTsSlow(true); }, 12000); } else setTsKey(k => k + 1); } catch (e) { setTsKey(k => k + 1); } };
  useEffect(() => { if (!dirty.current) setF(x => ({ ...x, message: initialMessage })); }, [initialMessage]);
  useEffect(() => { if (state === "ok") okRef.current?.focus(); }, [state]);
  const set = k => e => { if (k === "message") dirty.current = true; setF(x => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value })); setErrs(x => ({ ...x, [k]: undefined })); };

  const submit = async e => {
    e.preventDefault();
    if (f.hp) return;
    const er = {};
    if (!f.name.trim()) er.name = t.fName;
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = t.fEmail;
    if (!f.message.trim()) er.message = t.fMessage;
    if (!f.consent) er.consent = t.fConsent;
    if (Object.keys(er).length) { setErrs(er); setHint(t.required); formRef.current?.querySelector(`[name="${Object.keys(er)[0]}"]`)?.focus(); return; }
    if (siteKey && !tsToken.current) { setHint(t.captcha); return; }
    setErrs({}); setHint(""); setState("sending");
    try {
      // Try each location in order. A 404 or a network/CORS error means the script is not there, so nothing was delivered yet.
      const payload = JSON.stringify({ name: f.name, email: f.email, company: f.company, message: f.message, source, lang, _subject: subject || t.subject, _template: "table", _captcha: "false", _replyto: f.email, _honey: f.hp, "cf-turnstile-response": tsToken.current });
      let r = null, lastErr = "";
      for (const url of endpoints()) {
        try {
          const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: payload });
          if (res.status === 404) { lastErr = `HTTP 404 · ${new URL(url).pathname}`; continue; }
          r = res; break;
        } catch (err) { lastErr = `${String((err && err.message) || err)} · ${new URL(url).pathname}`; }
      }
      if (!r) { console.warn("Contact form:", lastErr); setDetail(lastErr); setState("err"); return; }
      const j = await r.json().catch(() => ({}));
      if (siteKey) { tsToken.current = ""; try { window.turnstile?.reset(tsId.current); } catch (e) {} } // Token ist einmalig
      if (r.ok && String(j.success) === "true") { setState("ok"); dirty.current = false; setF(x => ({ ...x, message: "", consent: false })); return; }
      console.warn("Contact form:", r.status, j.message);
      setDetail([`HTTP ${r.status}`, j.message, j.detail].filter(Boolean).join(" · "));
      setState(r.status === 429 ? "rate" : r.status === 403 && /captcha/i.test(j.message || "") ? "captcha" : /activat/i.test(j.message || "") ? "activate" : "err");
    } catch (err) { console.warn("Contact form:", err); setDetail(String(err && err.message || err)); setState("err"); }
  };

  const field = "mt-2 min-h-[48px] w-full rounded-xl border border-mist/40 bg-ink px-4 text-[16px] text-snow placeholder:text-mist focus:border-signal";
  if (state === "ok") return <p ref={okRef} tabIndex={-1} className="flex items-start gap-3 rounded-xl border border-signal/40 bg-signal/10 p-5 focus:outline-none" role="status"><Check size={20} className="mt-0.5 flex-none text-signal" />{t.ok}{source === "freelance" && contactForm.endpoints ? ` ${t.confirmSent}` : ""}</p>;

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="label">{t.name} *</span><input name="name" required aria-required="true" aria-invalid={!!errs.name} aria-describedby={errs.name ? "err-name" : undefined} autoComplete="name" value={f.name} onChange={set("name")} className={field} />{errs.name && <span id="err-name" className="mt-1 block text-sm text-signal">{errs.name}</span>}</label>
        <label className="block"><span className="label">{t.email} *</span><input name="email" required aria-required="true" aria-invalid={!!errs.email} aria-describedby={errs.email ? "err-email" : undefined} type="email" autoComplete="email" value={f.email} onChange={set("email")} className={field} />{errs.email && <span id="err-email" className="mt-1 block text-sm text-signal">{errs.email}</span>}</label>
      </div>
      <label className="block"><span className="label">{t.company}</span><input autoComplete="organization" value={f.company} onChange={set("company")} className={field} /></label>
      <label className="block"><span className="label">{t.message} *</span><textarea name="message" required aria-required="true" aria-invalid={!!errs.message} aria-describedby={errs.message ? "err-message" : undefined} rows={6} value={f.message} onChange={set("message")} className={`${field} py-3 leading-relaxed`} />{errs.message && <span id="err-message" className="mt-1 block text-sm text-signal">{errs.message}</span>}</label>
      <input type="text" tabIndex={-1} autoComplete="off" value={f.hp} onChange={set("hp")} className="hidden" aria-hidden="true" />
      <label className="flex min-h-[44px] items-start gap-3 py-1 text-sm text-mist">
        <input name="consent" type="checkbox" required aria-required="true" aria-invalid={!!errs.consent} checked={f.consent} onChange={set("consent")} className="mt-0.5 h-6 w-6 flex-none accent-[rgb(var(--c-signal))]" />
        <span>{t.consent} *{errs.consent && <span className="block text-signal">{errs.consent}</span>} <a className="text-snow underline decoration-signal" href={`/legal.html?lang=${lang}#privacy`}>{t.privacy}</a></span>
      </label>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      {siteKey ? <div ref={tsBox} className="min-h-[65px]" /> : <div />}
      <EngineButton ready={!!f.message.trim()} sending={state === "sending"} label={t.send} status={state === "sending" ? t.eIgn : f.message.trim() ? t.eReady : t.eOff} />
      </div>
      {siteKey && tsSlow && <div role="status" className="text-sm text-mist"><p>{t.slow} <button type="button" onClick={retryTs} className="text-snow underline decoration-signal">{t.retry}</button></p><p className="mt-1">{t.slowTip}</p></div>}
      {hint && <p className="text-sm text-signal" role="alert">{hint}</p>}
      {state === "err" && <div role="alert"><p className="text-sm text-signal">{t.err}</p>{detail && <p className="mt-1 break-words font-mono text-[11px] text-mist">{t.tech}: {detail}</p>}</div>}
      {state === "captcha" && <p className="text-sm text-signal" role="alert">{t.captchaFail}</p>}
      {state === "rate" && <p className="text-sm text-signal" role="alert">{t.rate}</p>}
      {state === "activate" && <p className="text-sm text-signal" role="alert">{t.activate}</p>}
    </form>
  );
}
