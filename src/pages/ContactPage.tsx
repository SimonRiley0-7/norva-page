import { useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Copy, Loader2, Mail, Send } from 'lucide-react';

export function ContactPage() {
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleCopy = () => {
    navigator.clipboard?.writeText('hello@meetnorva.com');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not send message. Please email hello@meetnorva.com directly.');
        return;
      }
      setSent(true);
    } catch {
      setErrorMsg('Network error. Please try again or email hello@meetnorva.com.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative z-10 mx-auto max-w-[640px] px-5 pt-28 pb-20 sm:px-6 md:pt-32">
      <div className="mb-8 text-center">
        <span className="font-mono text-[11.5px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
          Contact
        </span>
        <h1 className="mt-2 text-[36px] leading-[1.08] font-medium tracking-tight text-[#17171C] sm:text-[46px]">
          Get in{' '}
          <span className="font-serif font-normal text-[#7B5CF0] italic">touch.</span>
        </h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-[#5A5A66]">
          Questions about Private Beta access, partnerships, or OAuth integrations? Reach us
          directly.
        </p>
      </div>

      {/* Direct Email Card */}
      <div className="liquid-glass-card mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7B5CF0]/12 text-[#7B5CF0]">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-[#8E8E98]">Direct Email</div>
            <a
              href="mailto:hello@meetnorva.com"
              className="text-[15px] font-semibold text-[#17171C] hover:text-[#7B5CF0]"
            >
              hello@meetnorva.com
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3.5 py-2 text-xs font-medium text-[#17171C] transition-colors hover:bg-black/[0.03]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-emerald-700">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#5A5A66]" />
              <span>Copy Email</span>
            </>
          )}
        </button>
      </div>

      {/* 3-Field Contact Form */}
      {sent ? (
        <div className="liquid-glass-card flex flex-col items-center gap-2 rounded-[28px] p-8 text-center">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          <h2 className="text-lg font-semibold text-[#17171C]">Message sent!</h2>
          <p className="text-sm text-[#5A5A66]">
            Thanks, {name}. We&apos;ll reply to <strong>{email}</strong> from{' '}
            <span className="font-medium text-[#17171C]">hello@meetnorva.com</span>.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="liquid-glass-card space-y-4 rounded-[28px] p-6 sm:p-8"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#17171C]">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-black/[0.08] bg-white/85 px-3.5 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#17171C]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@startup.com"
              className="w-full rounded-xl border border-black/[0.08] bg-white/85 px-3.5 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#17171C]">Message</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us about your product or question..."
              className="w-full rounded-xl border border-black/[0.08] bg-white/85 px-3.5 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
            />
          </div>

          {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] px-6 py-3 text-sm font-medium text-white transition-all hover:bg-black disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Send Message</span>
              </>
            )}
          </button>
        </form>
      )}
    </section>
  );
}
