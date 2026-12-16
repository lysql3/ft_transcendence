import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";

const privacySections = [
  {
    title: "Account and session data",
    text: "CodeArena stores your account details, including your email address, username, and profile information. Session cookies keep you signed in. Session records may include your IP address and browser information. If you use GitHub sign-in, CodeArena receives account information from GitHub. When email verification codes are enabled, Brevo delivers those codes to your email address.",
  },
  {
    title: "Profiles and player activity",
    text: "Other players can see your username, avatar, bio, match results, and profile statistics. The leaderboard shows your rank and total XP. Friends can see whether you are online. Direct messages are stored so conversation participants can read their chat history.",
  },
  {
    title: "Code and browser storage",
    text: "When you run or submit code, CodeArena sends it to the configured judge for execution. The app stores submitted code and its verdict in your submission history. Editor drafts, the selected editor language, and your theme preference are saved in local storage in your browser. You can remove these local copies by clearing CodeArena’s site data.",
  },
  {
    title: "Your choices",
    text: "Use Settings to update your profile. For questions about your data or to request deletion of account records, contact the team running the CodeArena instance you use.",
  },
];

const termsSections = [
  {
    title: "Using CodeArena",
    text: "CodeArena is a 42 student project for practicing programming and competing in live coding matches. Keep your account credentials private and use the service with respect for other players.",
  },
  {
    title: "Fair play",
    text: "Follow the rules of each match. Use code you wrote or have permission to use, and avoid copying another player’s solution. Do not manipulate rankings, interfere with matches, or use the judge to access systems or data without permission.",
  },
  {
    title: "Code and community content",
    text: "Only submit code and upload content you have permission to share. CodeArena processes your code to run tests, record verdicts, and determine results. Keep secrets and personal information out of code, public profiles, and messages.",
  },
  {
    title: "Availability",
    text: "Features, challenges, and rankings may change as the project develops. Keep your own copies of solutions you want to retain. For questions about these terms, contact the team running your CodeArena instance.",
  },
];

export default function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const isPrivacy = kind === "privacy";
  const title = isPrivacy ? "Privacy Policy" : "Terms of Service";
  const sections = isPrivacy ? privacySections : termsSections;

  return (
    <main className="mx-auto w-full max-w-3xl px-gutter py-section">
      <Card variant="solid" padding="none" as="article" className="p-gutter" aria-labelledby="legal-title">
        <h1 id="legal-title" className="wrap-anywhere border-b border-border pb-5 text-3xl font-extrabold uppercase tracking-ui sm:text-5xl">
          {title}
        </h1>
        <div className="divide-y divide-border">
          {sections.map(({ title, text }) => (
            <section key={title} className="space-y-2 py-5">
              <h2 className="text-base font-semibold tracking-ui text-foreground">{title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{text}</p>
            </section>
          ))}
        </div>
        <Link
          to={isPrivacy ? "/terms" : "/privacy"}
          className="inline-block rounded-ui text-sm text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {isPrivacy ? "Terms of Service" : "Privacy Policy"}
        </Link>
      </Card>
    </main>
  );
}
