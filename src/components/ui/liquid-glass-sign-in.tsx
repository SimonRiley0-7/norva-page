"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type PointerEvent,
} from "react";
import { Eye, EyeOff } from "lucide-react";
import "./liquid-glass-sign-in-utils/liquid-glass-sign-in.css";

type Mode = "signup" | "signin";

type Props = {
  product?: string;
  onSubmit?: (v: {
    mode: Mode;
    fullName?: string;
    email: string;
    password: string;
  }) => Promise<{ confirmationRequired?: boolean } | void>;
  onOAuth?: (provider: "google" | "github") => Promise<void>;
  motion?: "full" | "reduced";
  className?: string;
};

const BEZEL = 20;

function lensMap(w: number, h: number) {
  const r = 30;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="x" x1="0" x2="1"><stop offset="0" stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="${BEZEL / 2.4}"/></filter></defs><rect width="${w}" height="${h}" fill="#000"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#x)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:difference"/><rect x="${BEZEL}" y="${BEZEL}" width="${w - BEZEL * 2}" height="${h - BEZEL * 2}" rx="${r - 8}" fill="#808080" filter="url(#b)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function Roll({ text }: { text: string }) {
  return (
    <span key={text} className="lgs__roll" aria-hidden="true">
      {text.split("").map((c, i) => (
        <span key={i} style={{ "--i": i } as CSSProperties}>
          {c === " " ? " " : c}
        </span>
      ))}
    </span>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12Z" />
    </svg>
  );
}

export function LiquidGlassSignIn({
  product = "Norva",
  onSubmit,
  onOAuth,
  motion = "full",
  className = "",
}: Props) {
  const uid = useId().replace(/:/g, "");
  const panel = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const opts = useRef<(HTMLButtonElement | null)[]>([]);
  const spring = useRef({ x: 0, w: 0, vx: 0, tx: 0, tw: 0, raf: 0 });
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [refract, setRefract] = useState(false);

  const [mode, setMode] = useState<Mode>("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<"google" | "github" | null>(null);
  const [phase, setPhase] = useState<"idle" | "busy" | "done">("idle");
  const [confirmEmailMode, setConfirmEmailMode] = useState(false);
  const [error, setError] = useState<{
    field: "name" | "email" | "pw" | "form";
    text: string;
  } | null>(null);
  const [squish, setSquish] = useState(0);

  const reduced = () =>
    motion === "reduced" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const chromium =
      /Chrome\//.test(navigator.userAgent) &&
      !/Edg\/|OPR\//.test(navigator.userAgent);
    setRefract(chromium && CSS.supports("backdrop-filter", "url(#x) blur(1px)"));
  }, []);

  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const read = () => setBox({ w: el.offsetWidth, h: el.offsetHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const paint = () => {
    const s = spring.current;
    const el = drop.current;
    if (!el) return;
    const v = Math.abs(s.vx);
    el.style.width = `${s.w}px`;
    el.style.transform = `translateX(${s.x}px) scale(${(1 + Math.min(0.22, v / 2600)).toFixed(3)}, ${(1 - Math.min(0.12, v / 4200)).toFixed(3)})`;
  };

  const aim = (i: number, jump = false) => {
    const b = opts.current[i];
    const s = spring.current;
    if (!b) return;
    s.tx = b.offsetLeft;
    s.tw = b.offsetWidth;
    if (jump || reduced()) {
      s.x = s.tx;
      s.w = s.tw;
      s.vx = 0;
      paint();
      return;
    }
    if (s.raf) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      s.vx += (-(s.x - s.tx) * 480 - s.vx * 28) * dt;
      s.x += s.vx * dt;
      s.w += (s.tw - s.w) * Math.min(1, dt * 14);
      paint();
      if (Math.abs(s.x - s.tx) < 0.2 && Math.abs(s.vx) < 2) {
        s.x = s.tx;
        s.w = s.tw;
        s.vx = 0;
        paint();
        s.raf = 0;
        return;
      }
      s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  };

  useLayoutEffect(() => {
    const t = track.current;
    if (!t) return;
    const m = () => aim(mode === "signup" ? 0 : 1, true);
    m();
    const ro = new ResizeObserver(m);
    ro.observe(t);
    return () => ro.disconnect();
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () => () => {
      cancelAnimationFrame(spring.current.raf);
      spring.current.raf = 0;
    },
    [],
  );

  const pick = (m: Mode) => {
    setMode(m);
    setError(null);
    aim(m === "signup" ? 0 : 1);
  };

  const light = (e: PointerEvent<HTMLDivElement>) => {
    const el = panel.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
  };

  const handleOAuthClick = async (provider: "google" | "github") => {
    if (!onOAuth || oauthBusy) return;
    setError(null);
    setOauthBusy(provider);
    try {
      await onOAuth(provider);
    } catch (err) {
      setOauthBusy(null);
      setError({
        field: "form",
        text: err instanceof Error ? err.message : "OAuth sign-in failed.",
      });
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === "signup" && !fullName.trim()) {
      return setError({ field: "name", text: "Please enter your name." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return setError({
        field: "email",
        text: "That email looks incomplete — check for a missing @ or domain.",
      });
    }
    if (pw.length < 6) {
      return setError({
        field: "pw",
        text: "Password must be at least 6 characters.",
      });
    }

    setError(null);
    setPhase("busy");
    try {
      const result = await onSubmit?.({
        mode,
        fullName: mode === "signup" ? fullName.trim() : undefined,
        email: email.trim(),
        password: pw,
      });
      setConfirmEmailMode(Boolean(result?.confirmationRequired));
      setSquish((s) => s + 1);
      setPhase("done");
    } catch (err) {
      setPhase("idle");
      setError({
        field: "form",
        text: err instanceof Error ? err.message : "Something went wrong. Try again.",
      });
    }
  };

  const lens = refract && box.w > 0;
  const label =
    phase === "busy"
      ? mode === "signup"
        ? "Creating account…"
        : "Signing in…"
      : mode === "signup"
        ? "Create account"
        : "Sign in";

  return (
    <section className={`lgs ${className}`} data-motion={motion}>
      <div className="lgs__aurora" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="lgs__lines" aria-hidden="true" />

      <div
        ref={panel}
        className="lgs__panel"
        data-squish={squish ? (squish % 2 ? "a" : "b") : undefined}
        onPointerMove={light}
        style={
          lens
            ? ({
                backdropFilter: `url(#${uid}-lens) blur(2px) saturate(1.5) brightness(1.03)`,
              } as CSSProperties)
            : undefined
        }
      >
        {lens && (
          <svg width="0" height="0" className="lgs__defs" aria-hidden="true">
            <filter
              id={`${uid}-lens`}
              x="0"
              y="0"
              width={box.w}
              height={box.h}
              filterUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={lensMap(box.w, box.h)}
                x="0"
                y="0"
                width={box.w}
                height={box.h}
                result="map"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="map"
                scale="-46"
                xChannelSelector="R"
                yChannelSelector="B"
              />
            </filter>
          </svg>
        )}
        <span className="lgs__rim" aria-hidden="true" />

        {phase === "done" ? (
          <div className="lgs__done" role="status">
            <span className="lgs__mark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                {confirmEmailMode ? (
                  <path d="M3.5 7.5h17v10h-17zM3.5 7.5l8.5 6 8.5-6" pathLength={1} />
                ) : (
                  <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
                )}
              </svg>
            </span>
            <h2 className="lgs__title">
              {confirmEmailMode ? "Check your inbox" : "Welcome to Norva"}
            </h2>
            <p className="lgs__sub">
              {confirmEmailMode ? (
                <>
                  We sent a confirmation link to <strong>{email}</strong>. Click it to open your
                  workspace.
                </>
              ) : (
                <>
                  Signed in as <strong>{email}</strong>. Opening your dashboard…
                </>
              )}
            </p>
            <button
              type="button"
              className="lgs__ghost"
              onClick={() => {
                setPhase("idle");
                setPw("");
              }}
            >
              Use a different email
            </button>
          </div>
        ) : (
          <>
            <p className="lgs__brand">
              <img src="/logo.png" alt="Norva" className="h-6 w-6 rounded-md object-contain" />
              {product}
            </p>
            <h2 className="lgs__title">
              {mode === "signup" ? "Create " : "Sign in to "}
              <span className="lgs__title-accent">{product}</span>
            </h2>
            <p className="lgs__sub">
              {mode === "signup"
                ? "Start with Google, GitHub, or email."
                : "Pick up where you left off."}
            </p>

            {/* Google & GitHub OAuth */}
            <div className="lgs__oauth">
              <button
                type="button"
                className="lgs__oauth-btn"
                disabled={oauthBusy !== null || phase === "busy"}
                onClick={() => handleOAuthClick("google")}
              >
                <GoogleIcon />
                <span>{oauthBusy === "google" ? "Connecting…" : "Google"}</span>
              </button>
              <button
                type="button"
                className="lgs__oauth-btn"
                disabled={oauthBusy !== null || phase === "busy"}
                onClick={() => handleOAuthClick("github")}
              >
                <GithubIcon />
                <span>{oauthBusy === "github" ? "Connecting…" : "GitHub"}</span>
              </button>
            </div>

            <div className="lgs__divider">
              <span>OR WITH EMAIL</span>
            </div>

            {/* Spring-Sliding Glass Drop: Create Account | Sign In (No Magic Link) */}
            <div
              ref={track}
              className="lgs__modes"
              role="radiogroup"
              aria-label="Account mode"
            >
              <span ref={drop} className="lgs__drop" aria-hidden="true" />
              {(["signup", "signin"] as const).map((m, i) => (
                <button
                  key={m}
                  ref={(el) => void (opts.current[i] = el)}
                  type="button"
                  role="radio"
                  aria-checked={mode === m}
                  tabIndex={mode === m ? 0 : -1}
                  className="lgs__mode"
                  onClick={() => pick(m)}
                >
                  {m === "signup" ? "Create account" : "Sign in"}
                </button>
              ))}
            </div>

            <form className="lgs__form" onSubmit={submit} noValidate>
              {/* Name field expands smoothly when Create account is selected */}
              <div className="lgs__more" data-open={mode === "signup" || undefined}>
                <div>
                  <label className="lgs__field">
                    <span className="lgs__label">Your Name</span>
                    <input
                      className="lgs__input"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      aria-invalid={error?.field === "name" || undefined}
                      placeholder="Shivam Wadatkar"
                      tabIndex={mode === "signup" ? 0 : -1}
                      disabled={mode !== "signup"}
                    />
                  </label>
                </div>
              </div>

              <label className="lgs__field">
                <span className="lgs__label">Email</span>
                <input
                  className="lgs__input"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={error?.field === "email" || undefined}
                  placeholder="you@startup.com"
                />
              </label>

              <label className="lgs__field">
                <span className="lgs__label">Password</span>
                <div className="lgs__input-wrap">
                  <input
                    className="lgs__input pr-10"
                    type={showPw ? "text" : "password"}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    aria-invalid={error?.field === "pw" || undefined}
                    placeholder="At least 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 cursor-pointer text-[#5A5A66] hover:text-[#17171C]"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {error && (
                <p id={`${uid}-err`} className="lgs__error" role="alert">
                  {error.text}
                </p>
              )}

              <button
                type="submit"
                className="lgs__submit"
                disabled={phase === "busy"}
                aria-label={label}
              >
                <Roll text={label} />
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}

export default LiquidGlassSignIn;
