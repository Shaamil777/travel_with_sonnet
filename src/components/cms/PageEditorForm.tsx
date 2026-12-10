"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { StoredPage } from "@/lib/cmsStore";
import type {
  AboutPageContent,
  ContactPageContent,
  HomePageContent,
  PageVersionSnapshot,
} from "@/types/cmsPage";
import { formatZodErrors, pageUpdateSchema } from "@/lib/cmsValidation";
import { SeoFieldsSection, type SeoFormValues } from "@/components/cms/SeoFieldsSection";
import { HomeSectionsEditor } from "@/components/cms/HomeSectionsEditor";
import { AboutSectionsEditor } from "@/components/cms/AboutSectionsEditor";
import { ContactSectionsEditor } from "@/components/cms/ContactSectionsEditor";

type EditorTab = "content" | "seo" | "preview" | "history";

export function PageEditorForm({ page }: { page: StoredPage }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as EditorTab | null) ?? "content";

  const [activeTab, setActiveTab] = useState<EditorTab>(
    ["content", "seo", "preview", "history"].includes(initialTab) ? initialTab : "content",
  );
  const [savedSnapshot, setSavedSnapshot] = useState<StoredPage>(page);
  const [status, setStatus] = useState<"Draft" | "Published">(page.status);
  const [versionNote, setVersionNote] = useState("");
  const [homeContent, setHomeContent] = useState<HomePageContent | undefined>(page.homeContent);
  const [aboutContent, setAboutContent] = useState<AboutPageContent | undefined>(page.aboutContent);
  const [contactContent, setContactContent] = useState<ContactPageContent | undefined>(
    page.contactContent,
  );
  const [seo, setSeo] = useState<SeoFormValues>(page.seo);
  const [versions, setVersions] = useState<PageVersionSnapshot[]>(page.versions);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const lastSubmitAtRef = useRef(0);
  const [notice, setNotice] = useState<string | null>(null);

  const deriveSummaryFields = () => {
    if (page.slug === "home" && homeContent) {
      return {
        headline: homeContent.hero.headline,
        bodySummary: homeContent.hero.supportingCopy,
      };
    }
    if (page.slug === "about" && aboutContent) {
      return {
        headline: aboutContent.brandIntro.heading,
        bodySummary: aboutContent.brandIntro.description,
      };
    }
    if (page.slug === "contact" && contactContent) {
      return {
        headline: contactContent.intro.heading,
        bodySummary: contactContent.intro.description,
      };
    }
    return { headline: savedSnapshot.headline, bodySummary: savedSnapshot.bodySummary };
  };

  const cleanLines = (lines: string[]) => lines.map((l) => l.trim()).filter(Boolean);

  const buildCleanPayload = (nextStatus: "Draft" | "Published") => {
    const { headline, bodySummary } = deriveSummaryFields();

    const cleanedHome: HomePageContent | undefined = homeContent
      ? {
          ...homeContent,
          introduction: {
            ...homeContent.introduction,
            paragraphs: cleanLines(homeContent.introduction.paragraphs),
          },
          strangersCamps: {
            ...homeContent.strangersCamps,
            highlights: cleanLines(homeContent.strangersCamps.highlights),
          },
          meetSonnet: {
            ...homeContent.meetSonnet,
            story: cleanLines(homeContent.meetSonnet.story),
            keyPoints: cleanLines(homeContent.meetSonnet.keyPoints),
          },
        }
      : undefined;

    const cleanedAbout: AboutPageContent | undefined = aboutContent
      ? {
          ...aboutContent,
          story: { ...aboutContent.story, paragraphs: cleanLines(aboutContent.story.paragraphs) },
          founder: {
            ...aboutContent.founder,
            paragraphs: cleanLines(aboutContent.founder.paragraphs),
          },
          operations: {
            ...aboutContent.operations,
            points: cleanLines(aboutContent.operations.points),
          },
          milestone: {
            ...aboutContent.milestone,
            highlights: cleanLines(aboutContent.milestone.highlights),
          },
        }
      : undefined;

    return {
      headline,
      bodySummary,
      status: nextStatus,
      versionNote: versionNote.trim(),
      homeContent: cleanedHome,
      aboutContent: cleanedAbout,
      contactContent,
      seo,
    };
  };

  const handleUploadPortrait = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const alt =
      (page.slug === "home"
        ? homeContent?.meetSonnet.portraitAlt
        : aboutContent?.founder.portraitAlt) || "Sonnet founder portrait";

    const formData = new FormData();
    formData.append("file", file);
    formData.append("altText", alt);
    formData.append("usedIn", `Page: ${page.title}`);

    setUploading(true);
    setNotice(null);
    try {
      const res = await fetch("/api/media", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error ?? "Portrait upload failed.");
        return;
      }
      if (page.slug === "home" && homeContent) {
        setHomeContent({
          ...homeContent,
          meetSonnet: { ...homeContent.meetSonnet, portraitImage: data.item.url },
        });
      }
      if (page.slug === "about" && aboutContent) {
        setAboutContent({
          ...aboutContent,
          founder: { ...aboutContent.founder, portraitImage: data.item.url },
        });
      }
      setNotice(`Uploaded portrait image: ${data.item.filename}`);
    } catch {
      setNotice("Network error while uploading portrait.");
    } finally {
      setUploading(false);
    }
  };

  const submitWithStatus = async (nextStatus: "Draft" | "Published") => {
    const now = Date.now();
    if (savingRef.current || now - lastSubmitAtRef.current < 500) return;
    setErrors({});
    setNotice(null);

    const payload = buildCleanPayload(nextStatus);
    const parsed = pageUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      const formatted = formatZodErrors(parsed.error);
      setErrors(formatted);
      setNotice(
        `Validation failed (${Object.keys(formatted).length} issue${Object.keys(formatted).length > 1 ? "s" : ""}). Fix highlighted fields before saving.`,
      );
      return;
    }

    lastSubmitAtRef.current = now;
    savingRef.current = true;
    setSaving(true);
    try {
      const res = await fetch(`/api/pages/${page.slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setNotice(data.error ?? "Failed to save page.");
        return;
      }
      const updated = data.page as StoredPage;
      setSavedSnapshot(updated);
      setStatus(updated.status);
      setHomeContent(updated.homeContent);
      setAboutContent(updated.aboutContent);
      setContactContent(updated.contactContent);
      setSeo(updated.seo);
      setVersions(updated.versions);
      setVersionNote("");
      setNotice(
        `Saved "${updated.title}" (v${updated.versions[0]?.versionNumber ?? 1}) as ${updated.status}. Public page updated.`,
      );
      router.refresh();
    } catch {
      setNotice("Network error while saving page.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    if (!window.confirm("Discard all unsaved edits and revert to the last saved version?")) return;
    setStatus(savedSnapshot.status);
    setHomeContent(savedSnapshot.homeContent);
    setAboutContent(savedSnapshot.aboutContent);
    setContactContent(savedSnapshot.contactContent);
    setSeo(savedSnapshot.seo);
    setVersionNote("");
    setErrors({});
    setNotice("Unsaved changes discarded.");
  };

  const handleRestoreVersion = async (version: PageVersionSnapshot) => {
    if (savingRef.current) return;
    if (
      !window.confirm(
        `Restore "${page.title}" to Version v${version.versionNumber} (${version.savedAt})?`,
      )
    ) {
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/pages/${page.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restoreVersion", versionId: version.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error ?? "Failed to restore version.");
        return;
      }
      const updated = data.page as StoredPage;
      setSavedSnapshot(updated);
      setStatus(updated.status);
      setHomeContent(updated.homeContent);
      setAboutContent(updated.aboutContent);
      setContactContent(updated.contactContent);
      setSeo(updated.seo);
      setVersions(updated.versions);
      setNotice(
        `Restored "${updated.title}" from v${version.versionNumber} (saved as v${updated.versions[0]?.versionNumber}).`,
      );
      setActiveTab("content");
      router.refresh();
    } catch {
      setNotice("Network error while restoring version.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitWithStatus("Published");
  };

  const errorEntries = Object.entries(errors);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Status Banner */}
      {notice && (
        <div role="status" className="border border-black p-4 text-sm">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* Validation Error Summary */}
      {errorEntries.length > 0 && (
        <div
          role="alert"
          data-testid="validation-errors"
          aria-label="Validation errors"
          className="border border-black p-4 text-xs"
        >
          <p className="font-bold uppercase">Validation Errors ({errorEntries.length})</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errorEntries.slice(0, 8).map(([key, msg]) => (
              <li key={key}>
                <code>{key}</code>: {msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Editor Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-black pb-3 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab("content")}
          className={`border border-black px-4 py-2 ${
            activeTab === "content" ? "font-bold underline" : ""
          }`}
        >
          1. Content Sections
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("seo")}
          className={`border border-black px-4 py-2 ${
            activeTab === "seo" ? "font-bold underline" : ""
          }`}
        >
          2. SEO &amp; Open Graph
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("preview")}
          className={`border border-black px-4 py-2 ${
            activeTab === "preview" ? "font-bold underline" : ""
          }`}
        >
          3. Preview Before Publishing
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`border border-black px-4 py-2 ${
            activeTab === "history" ? "font-bold underline" : ""
          }`}
        >
          4. Version History ({versions.length})
        </button>
      </div>

      {/* TAB 1: Content Sections */}
      {activeTab === "content" && (
        <div>
          {page.slug === "home" && homeContent && (
            <HomeSectionsEditor
              value={homeContent}
              onChange={setHomeContent}
              errors={errors}
              onUploadPortrait={(e) => void handleUploadPortrait(e)}
              uploading={uploading}
            />
          )}
          {page.slug === "about" && aboutContent && (
            <AboutSectionsEditor
              value={aboutContent}
              onChange={setAboutContent}
              errors={errors}
              onUploadPortrait={(e) => void handleUploadPortrait(e)}
              uploading={uploading}
            />
          )}
          {page.slug === "contact" && contactContent && (
            <ContactSectionsEditor
              value={contactContent}
              onChange={setContactContent}
              errors={errors}
            />
          )}
        </div>
      )}

      {/* TAB 2: SEO */}
      {activeTab === "seo" && <SeoFieldsSection values={seo} onChange={setSeo} errors={errors} />}

      {/* TAB 3: Live In-Editor Wireframe Preview */}
      {activeTab === "preview" && (
        <div className="space-y-4 border border-black p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black pb-3 text-xs">
            <strong>Live Draft Preview ({page.title}) — Unsaved changes reflected below</strong>
            <span>SEO Title: {seo.metaTitle || "(default)"}</span>
          </div>

          {page.slug === "home" && homeContent && (
            <div className="space-y-4 text-sm">
              <div className="border border-black p-4">
                <p className="text-xs uppercase">02 / Hero</p>
                <p className="text-xs">{homeContent.hero.eyebrow}</p>
                <h2 className="mt-1 text-2xl font-bold">{homeContent.hero.headline}</h2>
                <p className="mt-2">{homeContent.hero.supportingCopy}</p>
                <p className="mt-2 text-xs">
                  CTAs: [{homeContent.hero.primaryCtaLabel}] [{homeContent.hero.secondaryCtaLabel}]
                </p>
              </div>
              <div className="border border-black p-4">
                <p className="text-xs uppercase">03 / Introduction</p>
                <h3 className="text-lg font-bold">{homeContent.introduction.heading}</h3>
                <p className="mt-1 text-xs">
                  {homeContent.introduction.pillars.length} Brand Pillars:{" "}
                  {homeContent.introduction.pillars.map((p) => p.title).join(" · ")}
                </p>
              </div>
              <div className="border border-black p-4">
                <p className="text-xs uppercase">06 / Strangers Camps</p>
                <h3 className="text-lg font-bold">{homeContent.strangersCamps.heading}</h3>
                <p className="mt-1">{homeContent.strangersCamps.description}</p>
              </div>
              <div className="border border-black p-4">
                <p className="text-xs uppercase">07 / Meet Sonnet</p>
                <h3 className="text-lg font-bold">{homeContent.meetSonnet.heading}</h3>
                <p className="italic">&ldquo;{homeContent.meetSonnet.leadQuote}&rdquo;</p>
              </div>
              <div className="border border-black p-4">
                <p className="text-xs uppercase">
                  08 / Why Travel With Us ({homeContent.whyTravelWithUs.reasons.length} reasons) ·
                  10 / Testimonials ({homeContent.testimonials.items.length}) · 11 / Moments (
                  {homeContent.travelMoments.items.length})
                </p>
              </div>
              <div className="border border-black p-4">
                <p className="text-xs uppercase">13 / Final CTA</p>
                <h3 className="text-lg font-bold">{homeContent.finalCta.heading}</h3>
                <p className="mt-1">{homeContent.finalCta.description}</p>
              </div>
            </div>
          )}

          {page.slug === "about" && aboutContent && (
            <div className="space-y-4 text-sm">
              <div className="border border-black p-4">
                <p className="text-xs uppercase">01 / Brand Introduction</p>
                <h2 className="text-2xl font-bold">{aboutContent.brandIntro.heading}</h2>
                <p className="italic">&ldquo;{aboutContent.brandIntro.centralIdea}&rdquo;</p>
                <p className="mt-2">{aboutContent.brandIntro.description}</p>
              </div>
              <div className="border border-black p-4">
                <p className="text-xs uppercase">02 / Story &amp; 03 / Founder</p>
                <h3 className="font-bold">{aboutContent.story.heading}</h3>
                <h3 className="mt-2 font-bold">{aboutContent.founder.heading}</h3>
              </div>
              <div className="border border-black p-4">
                <p className="text-xs uppercase">
                  04 / Approach ({aboutContent.approach.steps.length} steps) · 06 / Philosophy (
                  {aboutContent.philosophy.pillars.length} pillars)
                </p>
                <p className="mt-2">
                  <strong>07 / Milestone:</strong> {aboutContent.milestone.metricNote}
                </p>
              </div>
            </div>
          )}

          {page.slug === "contact" && contactContent && (
            <div className="space-y-4 text-sm">
              <div className="border border-black p-4">
                <p className="text-xs uppercase">01 / Contact Intro</p>
                <h2 className="text-2xl font-bold">{contactContent.intro.heading}</h2>
                <p className="mt-2">{contactContent.intro.description}</p>
              </div>
              <div className="border border-black p-4">
                <p className="text-xs uppercase">02 / Direct Channels</p>
                <p>WhatsApp: {contactContent.channels.whatsappHref}</p>
                <p>Phone: {contactContent.channels.phoneNumber}</p>
                <p>Email: {contactContent.channels.emailAddress}</p>
                <p>Location: {contactContent.channels.locationText}</p>
                <p>
                  Social:{" "}
                  {contactContent.channels.socialLinks.map((s) => s.label).join(", ") || "None"}
                </p>
              </div>
              <div className="border border-black p-4">
                <p className="text-xs uppercase">03 / Form &amp; 04 / Map</p>
                <p>Form Heading: {contactContent.formSection.heading}</p>
                <p>Submit Button: [{contactContent.formSection.submitLabel}]</p>
                <p>Map Link: {contactContent.mapSection.mapHref}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Version History & Restore */}
      {activeTab === "history" && (
        <div id="version-history" className="space-y-4 border border-black p-5">
          <h2 className="text-base font-bold">
            Publish History &amp; Version Tracking ({versions.length} versions)
          </h2>
          <p className="text-xs">
            Every Save Draft or Publish creates a snapshot. Restore any previous version with one
            click.
          </p>
          <div className="overflow-x-auto border border-black">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-black">
                  <th className="p-3 font-bold">Version</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold">Saved At</th>
                  <th className="p-3 font-bold">By</th>
                  <th className="p-3 font-bold">Note / Headline</th>
                  <th className="p-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody>
                {versions.map((v, idx) => (
                  <tr key={v.id} className="border-b border-black last:border-b-0">
                    <td className="p-3 font-bold">
                      v{v.versionNumber} {idx === 0 && "(Current)"}
                    </td>
                    <td className="p-3">
                      <span className="border border-black px-2 py-0.5">{v.status}</span>
                    </td>
                    <td className="p-3">{v.savedAt}</td>
                    <td className="p-3">{v.savedBy}</td>
                    <td className="p-3">
                      <p className="font-bold">{v.note}</p>
                      <p>{v.headline}</p>
                    </td>
                    <td className="p-3">
                      {idx === 0 ? (
                        <span className="opacity-50">Active</span>
                      ) : (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleRestoreVersion(v)}
                          className="border border-black px-3 py-1 font-bold disabled:opacity-40"
                        >
                          Restore v{v.versionNumber}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div className="space-y-4 border border-black p-5">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Change / Version Note (optional — recorded in Version History)
          </label>
          <input
            type="text"
            value={versionNote}
            onChange={(e) => setVersionNote(e.target.value)}
            placeholder="e.g., Updated hero headline and added new testimonial"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black pt-4">
          <div className="text-xs">
            Current Status: <strong>{status}</strong> · Latest Version:{" "}
            <strong>v{versions[0]?.versionNumber ?? 1}</strong>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <button
              type="button"
              disabled={saving}
              onClick={handleDiscard}
              className="border border-black px-4 py-2 disabled:opacity-40"
            >
              Discard Changes
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void submitWithStatus("Draft")}
              className="border border-black px-4 py-2 disabled:opacity-40"
            >
              {saving ? "Saving..." : "Save Draft"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="border border-black px-5 py-2 font-bold disabled:opacity-40"
            >
              {saving ? "Publishing..." : "Publish Changes"}
            </button>
            <Link href={page.liveHref} className="border border-black px-4 py-2">
              View Live →
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}
