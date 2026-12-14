export function PrivacyPage() {
  return (
    <section className="relative z-10 mx-auto max-w-[780px] px-5 pt-28 pb-20 sm:px-6 md:pt-32">
      <div className="liquid-glass-card rounded-[28px] p-6 sm:rounded-[32px] sm:p-10">
        <span className="font-mono text-[11.5px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
          Legal
        </span>
        <h1 className="mt-2 text-[32px] leading-[1.1] font-medium tracking-tight text-[#17171C] sm:text-[42px]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-[#8E8E98]">
          Last updated: December 2026 · Contact:{' '}
          <a href="mailto:hello@meetnorva.com" className="text-[#7B5CF0] hover:underline">
            hello@meetnorva.com
          </a>
        </p>

        <div className="mt-8 space-y-7 text-[15px] leading-relaxed text-[#5A5A66]">
          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">1. Overview</h2>
            <p>
              Norva (<span className="font-medium text-[#17171C]">meetnorva.com</span>) helps
              early-stage founders discover relevant public conversations, draft human-like replies
              in their own writing style, and track waitlist signups or app downloads. We collect
              only the minimum data required to provide the service.
            </p>
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">2. Information We Collect</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-semibold text-[#17171C]">Account &amp; Waitlist Data:</strong>{' '}
                Your name, email address, and optional startup URL or campaign goal when you sign up
                for the waitlist or create an account.
              </li>
              <li>
                <strong className="font-semibold text-[#17171C]">Product Profile Data:</strong>{' '}
                Product name, description, target audience, verified key facts, waitlist link, and
                download link you provide.
              </li>
              <li>
                <strong className="font-semibold text-[#17171C]">Writing Style Samples (Optional):</strong>{' '}
                Text samples you explicitly upload or connect (such as WhatsApp <code className="font-mono text-xs">.txt</code> exports, X archive <code className="font-mono text-xs">tweets.js</code> exports, pasted samples, or public Reddit comments via official OAuth) used solely to model your writing style.
              </li>
              <li>
                <strong className="font-semibold text-[#17171C]">Connected OAuth Accounts:</strong>{' '}
                OAuth tokens (stored encrypted) for platforms you explicitly authorize (e.g., Reddit, X, LinkedIn).
              </li>
              <li>
                <strong className="font-semibold text-[#17171C]">Conversion &amp; Attribution Events:</strong>{' '}
                Aggregated link clicks (filtered for bots/crawlers) and verified waitlist signup or
                download events sent to your tracking links/webhooks.
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">3. How We Use Your Data</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>To match your product to relevant public threads on supported platforms.</li>
              <li>To generate replies that match your tone without fabricating product claims.</li>
              <li>To enforce platform rate limits, community rules, and human-approval workflows.</li>
              <li>
                We never sell your data, and we never use one founder&apos;s private data or writing
                style to generate content for another user.
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">
              4. Data Isolation, Storage &amp; Deletion
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                All user data is strictly isolated per account (<code className="font-mono text-xs">user_id</code> access controls).
              </li>
              <li>
                You can edit or delete your product profile, writing style, uploaded exports, or entire
                account at any time.
              </li>
              <li>
                To request immediate deletion of your waitlist entry or account data, email{' '}
                <a href="mailto:hello@meetnorva.com" className="text-[#7B5CF0] hover:underline">
                  hello@meetnorva.com
                </a>
                .
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-[#17171C]">5. Third-Party Platforms</h2>
            <p>
              Norva integrates with official platform APIs (such as Reddit, X, and LinkedIn) in
              accordance with their developer terms. You can revoke Norva&apos;s OAuth access at any
              time from your account settings or directly inside those platforms.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
