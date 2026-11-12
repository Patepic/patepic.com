import { useState } from "react";
import { toast } from "sonner";
import { sendContact, errorMessage } from "../lib/api";
import { Blossom } from "../components/ui/decor";
import { TextBox, PaperButton, PageHead } from "../components/paper";
import { WatchLinks } from "../components/WatchLinks";
import { usePageTitle } from "../hooks/usePageTitle";

const MAX_MESSAGE = 200;
const EMAIL = "contact@patepic.com";
const EMPTY = { name: "", email: "", subject: "", message: "" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
  usePageTitle("Contact");
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState({});

  const update = (k, v) => { setForm((f) => ({ ...f, [k]: v })); if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined })); };
  const charsOver = form.message.length > MAX_MESSAGE;

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Required";
    if (!form.email.trim()) e.email = "Required";
    else if (!EMAIL_RE.test(form.email)) e.email = "Please enter a valid email address";
    if (!form.subject.trim()) e.subject = "Required";
    if (!form.message.trim()) e.message = "Required";
    else if (form.message.length < 10) e.message = "Tell me a bit more (10+ chars)";
    else if (charsOver) e.message = `${form.message.length - MAX_MESSAGE} characters over the limit`;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const allFilled = form.name.trim() && form.email.trim() && EMAIL_RE.test(form.email) && form.subject.trim() && form.message.trim().length >= 10 && !charsOver;

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await sendContact(form);
      setSent(true);
      if (res?.dev_mode) toast.success("Message logged (Resend not configured)");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const error = (k) => errors[k] && <small className="field-error">{errors[k]}</small>;

  return (
    <div>
      <PageHead title="Contact">For sponsorships, review requests, collaborations and press. Use the form below or email me directly.</PageHead>

      <section className="contact">
        {sent ? (
          <div className="sent flipin">
            <div className="envelope" aria-hidden="true">
              <span className="envelope-flap" />
              <Blossom className="envelope-seal text-pink" stroke="var(--ink)" strokeWidth={10} />
            </div>
            <h2 className="h logo-type">Message sent!</h2>
            <TextBox className="sent-box">
              Thanks, {form.name.trim() || "friend"}! I read every message. Replies usually go out within a week.
            </TextBox>
            <div className="btnrow">
              <PaperButton alt onClick={() => { setSent(false); setForm(EMPTY); }}>Send another</PaperButton>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="letter flipin d4">
            <span className="letter-stamp" aria-hidden="true"><Blossom className="text-pink-dusty" stroke="var(--ink)" strokeWidth={10} /></span>
            <h2 className="letter-title logo-type">Send a message</h2>
            <div className="letter-row">
              <label>
                <span>Name</span>
                <input className="in" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Your name" autoComplete="name" />
                {error("name")}
              </label>
              <label>
                <span>Email</span>
                <input className="in" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" autoComplete="email" />
                {error("email")}
              </label>
            </div>
            <label>
              <span>Subject</span>
              <input className="in" value={form.subject} onChange={(e) => update("subject", e.target.value)} placeholder="Sponsorship, review request, collaboration…" />
              {error("subject")}
            </label>
            <label>
              <span>Message <em className={charsOver ? "is-over" : undefined}>{form.message.length} / {MAX_MESSAGE}</em></span>
              <textarea className="in" rows={6} value={form.message} onChange={(e) => update("message", e.target.value)} placeholder="What would you like to discuss?" />
              {error("message")}
            </label>
            <div className="letter-foot">
              <small>All fields are required.</small>
              <button type="submit" className="btn" disabled={loading || !allFilled}>{loading ? "Sending…" : "Send message ✉"}</button>
            </div>
          </form>
        )}

        <div className="contact-side">
          <div className="about-panel flipin d5">
            <h2 className="ph logo-type">Direct</h2>
            <dl className="direct">
              <div><dt>Email</dt><dd><a href={`mailto:${EMAIL}`} className="link break-all">{EMAIL}</a></dd></div>
              <div><dt>Reply time</dt><dd>Usually within a week</dd></div>
              <div><dt>Best for</dt><dd>Sponsorships, review requests, collaborations</dd></div>
            </dl>
          </div>
          <WatchLinks className="flipin d6" />
        </div>
      </section>
    </div>
  );
}
