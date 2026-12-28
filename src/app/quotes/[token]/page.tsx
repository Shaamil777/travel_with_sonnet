import type { Metadata } from "next";
import { Suspense } from "react";
import { MountainSnow } from "lucide-react";
import { SITE_DATA } from "@/data/site";
import { Proposal } from "./Proposal";
import styles from "./proposal.module.css";

export const metadata: Metadata = {
  title: `Travel proposal | ${SITE_DATA.brandName}`,
  description: "Review your trip details and travel proposal.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function QuotePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <main className={styles.page}>
      <article className={styles.sheet}>
        <header className={styles.brand}>
          <MountainSnow aria-hidden size={32} strokeWidth={1.6} />
          <div>
            <strong>{SITE_DATA.brandName}</strong>
            <p>{SITE_DATA.tagline}</p>
          </div>
        </header>
        <Suspense fallback={<p className={styles.message} role="status">Loading your proposal…</p>}>
          <Proposal params={params} />
        </Suspense>
      </article>
    </main>
  );
}
