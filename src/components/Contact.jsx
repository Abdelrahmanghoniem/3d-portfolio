import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import emailjs from "@emailjs/browser";
import { ArrowUpRight, Check, Copy, Send } from "lucide-react";
import { links } from "../constants";
import { copyText, EVENTS, supernova, toast } from "../utils/events";
import { isModKey, shortcut } from "../utils/platform";
import Section from "./Section";
import { Magnetic } from "./ui";

const TOPICS = [
  { label: "Job opportunity", text: "Hi Abdelrahman, I'd like to talk to you about a role at " },
  { label: "Freelance project", text: "Hi Abdelrahman, I have a project in mind: " },
  { label: "Just saying hi", text: "Hi Abdelrahman, I found your portfolio and " },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALIDATE = {
  name: (v) => (v.trim().length >= 2 ? "" : "At least 2 characters"),
  email: (v) => (EMAIL_RE.test(v.trim()) ? "" : "Enter a valid email address"),
  message: (v) => (v.trim().length >= 10 ? "" : `${Math.max(10 - v.trim().length, 0)} more characters`),
};

// Time in Cairo and whether I'm likely at my desk (Sun–Thu, 9:00–18:00 is the Egyptian work week).
function useCairoTime() {
  const read = () => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo",
        hour: "2-digit",
        minute: "2-digit",
        weekday: "short",
        hour12: false,
      })
        .formatToParts(new Date())
        .map((p) => [p.type, p.value]),
    );
    const hour = Number(parts.hour);
    const workday = !["Fri", "Sat"].includes(parts.weekday);
    return { time: `${parts.hour}:${parts.minute}`, online: workday && hour >= 9 && hour < 18 };
  };
  const [now, setNow] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setNow(read()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const env = import.meta.env;
const emailConfigured = Boolean(
  env.VITE_APP_EMAILJS_SERVICE_ID && env.VITE_APP_EMAILJS_TEMPLATE_ID && env.VITE_APP_EMAILJS_PUBLIC_KEY,
);

const empty = { name: "", email: "", message: "", company: "" };

function Field({ name, label, error, touched, children }) {
  const ok = touched && !error;
  return (
    <label className="block">
      <span className="field-label flex justify-between">
        {label}
        <span className={`inline-flex items-center gap-1 ${ok ? "text-mint" : "text-amber"}`} aria-live="polite">
          {ok ? <Check size={15} aria-label="Looks good" /> : touched ? error : ""}
        </span>
      </span>
      {children}
      <span id={`${name}-error`} className="sr-only">
        {touched ? error : ""}
      </span>
    </label>
  );
}

// What the message will look like when it lands in my inbox.
function InboxPreview({ form }) {
  const show = form.name || form.email || form.message;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          className="card w-full max-w-sm p-4 text-left shadow-2xl"
        >
          <p className="flex justify-between text-xs text-muted">
            <span>Inbox preview</span>
            <span>just now</span>
          </p>
          <p className="mt-2 truncate font-medium text-text">{form.name || "Your name"}</p>
          <p className="truncate font-mono text-xs text-muted">{form.email || "you@company.com"}</p>
          <p className="mt-2 truncate text-sm text-text">Hello from {form.name || "…"}</p>
          <p className="mt-1 line-clamp-3 text-sm text-muted">
            {form.message || "Your message will appear here as you type."}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Contact() {
  const [form, setForm] = useState(empty);
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState({ state: "idle", message: "" });
  const formRef = useRef(null);
  const { time, online } = useCairoTime();

  const errors = Object.fromEntries(Object.entries(VALIDATE).map(([k, check]) => [k, check(form[k])]));
  const valid = !errors.name && !errors.email && !errors.message;

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const onBlur = (e) => setTouched((t) => ({ ...t, [e.target.name]: true }));

  // The terminal's `hire` wizard fills the form in.
  useEffect(() => {
    const onPrefill = (e) => {
      setForm((f) => ({ ...f, ...e.detail }));
      setTouched({ name: true, email: true, message: true });
      toast("Form filled from the terminal");
    };
    window.addEventListener(EVENTS.prefill, onPrefill);
    return () => window.removeEventListener(EVENTS.prefill, onPrefill);
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, message: true });
    // Honeypot: real people never see or fill the "company" field.
    if (form.company) return;
    if (!valid) {
      const firstInvalid = ["name", "email", "message"].find((k) => errors[k]);
      formRef.current?.querySelector(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    if (!emailConfigured) {
      supernova();
      window.location.href = `mailto:${links.email}?subject=${encodeURIComponent(`Hello from ${form.name}`)}&body=${encodeURIComponent(form.message)}`;
      return;
    }
    setStatus({ state: "sending", message: "" });
    try {
      await emailjs.send(
        env.VITE_APP_EMAILJS_SERVICE_ID,
        env.VITE_APP_EMAILJS_TEMPLATE_ID,
        {
          from_name: form.name.trim(),
          to_name: "Abdelrahman Ghoniem",
          from_email: form.email.trim(),
          to_email: links.email,
          message: form.message.trim(),
        },
        { publicKey: env.VITE_APP_EMAILJS_PUBLIC_KEY },
      );
      setForm(empty);
      setTouched({});
      setStatus({ state: "sent", message: "Thanks, your message is on its way. I'll reply soon." });
      supernova();
      toast("Message sent");
    } catch (err) {
      console.error(err);
      setStatus({ state: "error", message: `Something went wrong. You can email me directly at ${links.email}.` });
    }
  };

  const sending = status.state === "sending";
  const fieldProps = (name) => ({
    name,
    value: form[name],
    onChange,
    onBlur,
    "aria-invalid": Boolean(touched[name] && errors[name]),
    "aria-describedby": `${name}-error`,
    className: `field ${touched[name] && errors[name] ? "!border-amber/70" : ""} ${touched[name] && !errors[name] ? "!border-mint/50" : ""}`,
  });

  return (
    <Section id="contact" title="Let's build something.">
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <div>
          <p className="max-w-lg text-balance text-lg text-muted">Open to full-stack roles, remote or in Cairo. Send a message or email me directly.</p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <a href={`mailto:${links.email}`} className="btn-ghost text-sm">
              {links.email}
            </a>
            <Magnetic>
              <button
                type="button"
                onClick={() => copyText(links.email, "Email copied")}
                className="btn-ghost text-sm"
              >
                <Copy size={15} aria-hidden="true" /> Copy
              </button>
            </Magnetic>
            <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className="btn-ghost text-sm">
              LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>

          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <span
              className={`inline-block h-2 w-2 rounded-full ${online ? "bg-mint shadow-[0_0_8px_#5eead4]" : "bg-amber"}`}
            />
            <span className="tabular-nums text-text">{time}</span> in Cairo ·{" "}
            {online
              ? "probably at my desk, replies usually the same day"
              : "off hours here, I'll reply on the next working day"}
          </p>

          <form ref={formRef} onSubmit={onSubmit} noValidate className="card spot mt-8 space-y-5 p-6 sm:p-8">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field name="name" label="Name" error={errors.name} touched={touched.name}>
                <input {...fieldProps("name")} maxLength={100} autoComplete="name" placeholder="Your name" />
              </Field>
              <Field name="email" label="Email" error={errors.email} touched={touched.email}>
                <input {...fieldProps("email")} type="email" autoComplete="email" placeholder="you@company.com" />
              </Field>
            </div>
            <div>
              <span className="field-label">Start with</span>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => {
                      setForm((f) => ({ ...f, message: t.text }));
                      requestAnimationFrame(() => {
                        const area = formRef.current?.querySelector("textarea");
                        area?.focus();
                        area?.setSelectionRange(t.text.length, t.text.length);
                      });
                    }}
                    className="chip hover:!border-mint/60 hover:!text-mint"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <Field
              name="message"
              label={`Message · ${form.message.length}/4000`}
              error={errors.message}
              touched={touched.message}
            >
              <textarea
                {...fieldProps("message")}
                maxLength={4000}
                rows={5}
                onKeyDown={(e) => {
                  if (isModKey(e) && e.key === "Enter") {
                    e.preventDefault();
                    formRef.current?.requestSubmit();
                  }
                }}
                className={`${fieldProps("message").className} resize-y`}
                placeholder="What are you working on?"
              />
            </Field>
            <label className="hidden" aria-hidden="true">
              Company
              <input name="company" tabIndex={-1} autoComplete="off" value={form.company} onChange={onChange} />
            </label>

            <div className="flex flex-wrap items-center gap-4">
              <Magnetic strength={0.2}>
                <button type="submit" disabled={sending} aria-busy={sending} className="btn-primary disabled:cursor-wait disabled:opacity-60">
                  {sending ? "Sending…" : "Send message"}
                  <Send size={16} aria-hidden="true" className={sending ? "animate-pulse" : ""} />
                </button>
              </Magnetic>
              <span className="text-sm text-muted">
                or <kbd>{shortcut("Enter")}</kbd>
              </span>
              <p role="status" className={`w-full text-sm ${status.state === "error" ? "text-amber" : "text-mint"}`}>
                {status.message}
              </p>
            </div>
          </form>

          <div className="mt-6 lg:hidden">
            <InboxPreview form={form} />
          </div>
        </div>

        {/* The background particles form a globe in this space; the preview floats over it. */}
        <div
          id="globe-anchor"
          className="relative hidden aspect-square w-full max-w-[520px] flex-col items-center justify-end gap-4 lg:flex"
        >
          <InboxPreview form={form} />
          <p className="whitespace-nowrap text-sm text-muted">
            Cairo, Egypt · <span className="tabular-nums">{time}</span> · remote-friendly
          </p>
        </div>
      </div>
    </Section>
  );
}
