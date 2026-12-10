"use client";

import type { ChangeEvent } from "react";
import type { AboutPageContent } from "@/types/cmsPage";

interface AboutSectionsEditorProps {
  value: AboutPageContent;
  onChange: (next: AboutPageContent) => void;
  errors: Record<string, string>;
  onUploadPortrait: (e: ChangeEvent<HTMLInputElement>) => void;
  uploading: boolean;
}

export function AboutSectionsEditor({
  value,
  onChange,
  errors,
  onUploadPortrait,
  uploading,
}: AboutSectionsEditorProps) {
  const err = (path: string) => errors[`aboutContent.${path}`];

  return (
    <div className="space-y-6">
      {/* 01 Brand Intro */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          01 / Brand Introduction
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Heading *</label>
          <input
            type="text"
            value={value.brandIntro.heading}
            onChange={(e) =>
              onChange({ ...value, brandIntro: { ...value.brandIntro, heading: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {err("brandIntro.heading") && (
            <p className="mt-1 text-xs font-bold">Error: {err("brandIntro.heading")}</p>
          )}
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Central Idea Quote *</label>
          <input
            type="text"
            value={value.brandIntro.centralIdea}
            onChange={(e) =>
              onChange({
                ...value,
                brandIntro: { ...value.brandIntro, centralIdea: e.target.value },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {err("brandIntro.centralIdea") && (
            <p className="mt-1 text-xs font-bold">Error: {err("brandIntro.centralIdea")}</p>
          )}
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Intro Description *</label>
          <textarea
            rows={3}
            value={value.brandIntro.description}
            onChange={(e) =>
              onChange({
                ...value,
                brandIntro: { ...value.brandIntro, description: e.target.value },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {err("brandIntro.description") && (
            <p className="mt-1 text-xs font-bold">Error: {err("brandIntro.description")}</p>
          )}
        </div>
      </fieldset>

      {/* 02 Story */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          02 / The Story Behind Travel with Sonnet
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Story Heading *</label>
          <input
            type="text"
            value={value.story.heading}
            onChange={(e) =>
              onChange({ ...value, story: { ...value.story, heading: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {err("story.heading") && (
            <p className="mt-1 text-xs font-bold">Error: {err("story.heading")}</p>
          )}
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Story Paragraphs * (one paragraph per line)
          </label>
          <textarea
            rows={5}
            value={value.story.paragraphs.join("\n")}
            onChange={(e) =>
              onChange({
                ...value,
                story: { ...value.story, paragraphs: e.target.value.split("\n") },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {err("story.paragraphs") && (
            <p className="mt-1 text-xs font-bold">Error: {err("story.paragraphs")}</p>
          )}
        </div>
      </fieldset>

      {/* 03 Meet Founder */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          03 / Meet the Founder — Sonnet
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Founder Heading *</label>
          <input
            type="text"
            value={value.founder.heading}
            onChange={(e) =>
              onChange({ ...value, founder: { ...value.founder, heading: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Founder Bio Paragraphs * (one per line)
          </label>
          <textarea
            rows={4}
            value={value.founder.paragraphs.join("\n")}
            onChange={(e) =>
              onChange({
                ...value,
                founder: { ...value.founder, paragraphs: e.target.value.split("\n") },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Portrait Image URL</label>
            <input
              type="text"
              value={value.founder.portraitImage}
              onChange={(e) =>
                onChange({
                  ...value,
                  founder: { ...value.founder, portraitImage: e.target.value },
                })
              }
              placeholder="/uploads/sonnet.jpg"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">
              Portrait Alt Text * (Mandatory)
            </label>
            <input
              type="text"
              value={value.founder.portraitAlt}
              onChange={(e) =>
                onChange({ ...value, founder: { ...value.founder, portraitAlt: e.target.value } })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {err("founder.portraitAlt") && (
              <p className="mt-1 text-xs font-bold">Error: {err("founder.portraitAlt")}</p>
            )}
          </div>
        </div>
        <div className="border border-black p-3 text-xs">
          <label className="block font-bold uppercase">Upload Founder Portrait (max 5 MB)</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            disabled={uploading}
            onChange={onUploadPortrait}
            className="mt-2 block text-xs"
          />
          {uploading && <p className="mt-1">Uploading portrait...</p>}
        </div>
      </fieldset>

      {/* 04 Planning & Leading Approach */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          04 / Planning &amp; Leading Approach
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Section Heading *</label>
          <input
            type="text"
            value={value.approach.heading}
            onChange={(e) =>
              onChange({ ...value, approach: { ...value.approach, heading: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div className="space-y-3">
          {value.approach.steps.map((step, idx) => (
            <div key={idx} className="space-y-2 border border-black p-3">
              <div className="flex items-center justify-between text-xs">
                <strong>Step 0{idx + 1}</strong>
                {value.approach.steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        approach: {
                          ...value.approach,
                          steps: value.approach.steps.filter((_, i) => i !== idx),
                        },
                      })
                    }
                    className="border border-black px-2 py-0.5"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                value={step.title}
                onChange={(e) =>
                  onChange({
                    ...value,
                    approach: {
                      ...value.approach,
                      steps: value.approach.steps.map((s, i) =>
                        i === idx ? { ...s, title: e.target.value } : s,
                      ),
                    },
                  })
                }
                placeholder="Step title *"
                className="w-full border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <textarea
                rows={2}
                value={step.detail}
                onChange={(e) =>
                  onChange({
                    ...value,
                    approach: {
                      ...value.approach,
                      steps: value.approach.steps.map((s, i) =>
                        i === idx ? { ...s, detail: e.target.value } : s,
                      ),
                    },
                  })
                }
                placeholder="Step description *"
                className="w-full border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              approach: {
                ...value.approach,
                steps: [...value.approach.steps, { title: "", detail: "" }],
              },
            })
          }
          className="border border-black px-3 py-1.5 text-xs font-bold"
        >
          + Add Approach Step
        </button>
      </fieldset>

      {/* 05 Operations */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          05 / How Travel with Sonnet Operates
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Heading *</label>
          <input
            type="text"
            value={value.operations.heading}
            onChange={(e) =>
              onChange({ ...value, operations: { ...value.operations, heading: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Operational Bullet Points * (one per line)
          </label>
          <textarea
            rows={4}
            value={value.operations.points.join("\n")}
            onChange={(e) =>
              onChange({
                ...value,
                operations: { ...value.operations, points: e.target.value.split("\n") },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </fieldset>

      {/* 06 Travel Philosophy */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          06 / Travel Philosophy
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Heading *</label>
          <input
            type="text"
            value={value.philosophy.heading}
            onChange={(e) =>
              onChange({ ...value, philosophy: { ...value.philosophy, heading: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div className="space-y-3">
          {value.philosophy.pillars.map((pillar, idx) => (
            <div key={idx} className="space-y-2 border border-black p-3">
              <div className="flex items-center justify-between text-xs">
                <strong>Pillar #{idx + 1}</strong>
                {value.philosophy.pillars.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        philosophy: {
                          ...value.philosophy,
                          pillars: value.philosophy.pillars.filter((_, i) => i !== idx),
                        },
                      })
                    }
                    className="border border-black px-2 py-0.5"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                value={pillar.title}
                onChange={(e) =>
                  onChange({
                    ...value,
                    philosophy: {
                      ...value.philosophy,
                      pillars: value.philosophy.pillars.map((p, i) =>
                        i === idx ? { ...p, title: e.target.value } : p,
                      ),
                    },
                  })
                }
                placeholder="Pillar title *"
                className="w-full border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <textarea
                rows={2}
                value={pillar.detail}
                onChange={(e) =>
                  onChange({
                    ...value,
                    philosophy: {
                      ...value.philosophy,
                      pillars: value.philosophy.pillars.map((p, i) =>
                        i === idx ? { ...p, detail: e.target.value } : p,
                      ),
                    },
                  })
                }
                placeholder="Pillar detail *"
                className="w-full border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              philosophy: {
                ...value.philosophy,
                pillars: [...value.philosophy.pillars, { title: "", detail: "" }],
              },
            })
          }
          className="border border-black px-3 py-1.5 text-xs font-bold"
        >
          + Add Philosophy Pillar
        </button>
      </fieldset>

      {/* 07 Milestone & 08 Testimonials Heading */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          07 / Milestone &amp; 08 / Testimonials Heading
        </legend>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Milestone Heading *</label>
            <input
              type="text"
              value={value.milestone.heading}
              onChange={(e) =>
                onChange({ ...value, milestone: { ...value.milestone, heading: e.target.value } })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Metric Box Title *</label>
            <input
              type="text"
              value={value.milestone.metricTitle}
              onChange={(e) =>
                onChange({
                  ...value,
                  milestone: { ...value.milestone, metricTitle: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Confirmed Metric Text (Update once exact trips/groups count is confirmed)
          </label>
          <textarea
            rows={2}
            value={value.milestone.metricNote}
            onChange={(e) =>
              onChange({ ...value, milestone: { ...value.milestone, metricNote: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Track Record Highlights * (one per line)
          </label>
          <textarea
            rows={3}
            value={value.milestone.highlights.join("\n")}
            onChange={(e) =>
              onChange({
                ...value,
                milestone: { ...value.milestone, highlights: e.target.value.split("\n") },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Testimonials Heading *</label>
          <input
            type="text"
            value={value.testimonialsHeading}
            onChange={(e) => onChange({ ...value, testimonialsHeading: e.target.value })}
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </fieldset>
    </div>
  );
}
