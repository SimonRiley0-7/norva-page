export function TermsPage() {
  return (
    <section className="relative z-10 mx-auto max-w-[780px] px-5 pt-28 pb-20 sm:px-6 md:pt-32">
      <div className="liquid-glass-card rounded-[28px] p-6 sm:rounded-[32px] sm:p-10">
        <span className="font-mono text-[11.5px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
          Legal
        </span>
        <h1 className="mt-2 text-[32px] leading-[1.1] font-medium tracking-tight text-[#17171C] sm:text-[42px]">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-[#8E8E98]">
          Last updated: December 2026 · Contact:{' '}
          <a href="mailto:hello@meetnorva.com" className="text-[#7B5CF0] hover:underline">
            hello@meetnorva.com
          </a>
        </p>

        <div className="mt-8 space-y-7 text-[15px] leading-relaxed text-[#5A5A66]">
          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">1. Acceptance of Terms</h2>
            <p>
              By accessing <span className="font-medium text-[#17171C]">meetnorva.com</span> or
              joining the Norva Private Beta, you agree to these Terms of Service.
            </p>
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">2. What Norva Does</h2>
            <p>
              Norva provides AI-assisted customer discovery, Voice DNA style matching, Q&amp;A reply
              drafting, and conversion attribution for founders.
            </p>
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">
              3. Acceptable Use &amp; Platform Compliance
            </h2>
            <p className="mb-2">You agree NOT to use Norva for:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>Bulk spam, unsolicited mass DMs, or deceptive impersonation.</li>
              <li>
                Violating Reddit, X, LinkedIn, or other third-party platform Terms of Service or
                subreddit/community rules.
              </li>
              <li>
                Automated vote manipulation, fake engagement, or bypassing platform bans/limits.
              </li>
            </ul>
            <p className="mt-3">
              Norva enforces pacing limits, community-rule checks, and human-review/assisted-open
              modes, but you remain responsible for all content published from your connected
              accounts.
            </p>
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">
              4. AI-Generated Drafts &amp; Accuracy
            </h2>
            <p>
              While Norva grounds product claims in the verified facts you provide, AI outputs may
              still contain errors. You are responsible for reviewing drafts and ensuring all claims
              about your product, pricing, or links are accurate before publishing.
            </p>
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">
              5. Private Beta Availability
            </h2>
            <p>
              Norva is currently in Private Beta. Features, limits, and integrations may change or
              experience downtime while we improve the product.
            </p>
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">6. Termination</h2>
            <p>
              We may suspend accounts that abuse platform rules or engage in spam. You may stop
              using Norva and request data deletion at any time via{' '}
              <a href="mailto:hello@meetnorva.com" className="text-[#7B5CF0] hover:underline">
                hello@meetnorva.com
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
