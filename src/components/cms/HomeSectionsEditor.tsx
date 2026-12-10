"use client";

import type { ChangeEvent } from "react";
import type { HomePageContent } from "@/types/cmsPage";

interface HomeSectionsEditorProps {
  value: HomePageContent;
  onChange: (next: HomePageContent) => void;
  errors: Record<string, string>;
  onUploadPortrait: (e: ChangeEvent<HTMLInputElement>) => void;
  uploading: boolean;
}

export function HomeSectionsEditor({
  value,
  onChange,
  errors,
  onUploadPortrait,
  uploading,
}: HomeSectionsEditorProps) {
  const err = (path: string) => errors[`homeContent.${path}`];

  return (
    <div className="space-y-6">
      {/* 02 Hero Fallback Copy */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          02 / Hero Fallback Copy (Overridden when an Active Hero Banner exists)
        </legend>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Eyebrow *</label>
            <input
              type="text"
              value={value.hero.eyebrow}
              onChange={(e) =>
                onChange({ ...value, hero: { ...value.hero, eyebrow: e.target.value } })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Hero Headline *</label>
            <input
              type="text"
              value={value.hero.headline}
              onChange={(e) =>
                onChange({ ...value, hero: { ...value.hero, headline: e.target.value } })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {err("hero.headline") && (
              <p className="mt-1 text-xs font-bold">Error: {err("hero.headline")}</p>
            )}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Supporting Copy *</label>
          <textarea
            rows={3}
            value={value.hero.supportingCopy}
            onChange={(e) =>
              onChange({ ...value, hero: { ...value.hero, supportingCopy: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {err("hero.supportingCopy") && (
            <p className="mt-1 text-xs font-bold">Error: {err("hero.supportingCopy")}</p>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <input
            type="text"
            value={value.hero.primaryCtaLabel}
            onChange={(e) =>
              onChange({ ...value, hero: { ...value.hero, primaryCtaLabel: e.target.value } })
            }
            placeholder="Primary CTA Label"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.hero.primaryCtaHref}
            onChange={(e) =>
              onChange({ ...value, hero: { ...value.hero, primaryCtaHref: e.target.value } })
            }
            placeholder="Primary CTA Link"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.hero.secondaryCtaLabel}
            onChange={(e) =>
              onChange({ ...value, hero: { ...value.hero, secondaryCtaLabel: e.target.value } })
            }
            placeholder="Secondary CTA Label"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.hero.secondaryCtaHref}
            onChange={(e) =>
              onChange({ ...value, hero: { ...value.hero, secondaryCtaHref: e.target.value } })
            }
            placeholder="Secondary CTA Link"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </fieldset>

      {/* 03 Introduction & Brand Pillars */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          03 / Introduction &amp; Brand Communication Pillars
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Heading *</label>
          <input
            type="text"
            value={value.introduction.heading}
            onChange={(e) =>
              onChange({
                ...value,
                introduction: { ...value.introduction, heading: e.target.value },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Paragraphs * (one per line)
          </label>
          <textarea
            rows={4}
            value={value.introduction.paragraphs.join("\n")}
            onChange={(e) =>
              onChange({
                ...value,
                introduction: { ...value.introduction, paragraphs: e.target.value.split("\n") },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase">
            Brand Pillars ({value.introduction.pillars.length})
          </p>
          {value.introduction.pillars.map((pillar, idx) => (
            <div key={idx} className="grid gap-2 border border-black p-3 md:grid-cols-3">
              <input
                type="text"
                value={pillar.title}
                onChange={(e) =>
                  onChange({
                    ...value,
                    introduction: {
                      ...value.introduction,
                      pillars: value.introduction.pillars.map((p, i) =>
                        i === idx ? { ...p, title: e.target.value } : p,
                      ),
                    },
                  })
                }
                placeholder="Pillar title *"
                className="border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <input
                type="text"
                value={pillar.description}
                onChange={(e) =>
                  onChange({
                    ...value,
                    introduction: {
                      ...value.introduction,
                      pillars: value.introduction.pillars.map((p, i) =>
                        i === idx ? { ...p, description: e.target.value } : p,
                      ),
                    },
                  })
                }
                placeholder="Pillar description *"
                className="border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <button
                type="button"
                disabled={value.introduction.pillars.length <= 1}
                onClick={() =>
                  onChange({
                    ...value,
                    introduction: {
                      ...value.introduction,
                      pillars: value.introduction.pillars.filter((_, i) => i !== idx),
                    },
                  })
                }
                className="border border-black px-3 py-1.5 text-xs disabled:opacity-40"
              >
                Remove Pillar
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                introduction: {
                  ...value.introduction,
                  pillars: [...value.introduction.pillars, { title: "", description: "" }],
                },
              })
            }
            className="border border-black px-3 py-1.5 text-xs font-bold"
          >
            + Add Pillar
          </button>
        </div>
      </fieldset>

      {/* 06 Strangers Camps */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          06 / Strangers Camps Section
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Heading *</label>
          <input
            type="text"
            value={value.strangersCamps.heading}
            onChange={(e) =>
              onChange({
                ...value,
                strangersCamps: { ...value.strangersCamps, heading: e.target.value },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Description *</label>
          <textarea
            rows={3}
            value={value.strangersCamps.description}
            onChange={(e) =>
              onChange({
                ...value,
                strangersCamps: { ...value.strangersCamps, description: e.target.value },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Highlights * (one per line)
          </label>
          <textarea
            rows={4}
            value={value.strangersCamps.highlights.join("\n")}
            onChange={(e) =>
              onChange({
                ...value,
                strangersCamps: {
                  ...value.strangersCamps,
                  highlights: e.target.value.split("\n"),
                },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase">How It Works Steps</p>
          {value.strangersCamps.steps.map((s, idx) => (
            <div key={idx} className="grid gap-2 border border-black p-3 md:grid-cols-3">
              <input
                type="text"
                value={s.title}
                onChange={(e) =>
                  onChange({
                    ...value,
                    strangersCamps: {
                      ...value.strangersCamps,
                      steps: value.strangersCamps.steps.map((item, i) =>
                        i === idx ? { ...item, title: e.target.value } : item,
                      ),
                    },
                  })
                }
                placeholder={`Step ${idx + 1} title`}
                className="border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <input
                type="text"
                value={s.detail}
                onChange={(e) =>
                  onChange({
                    ...value,
                    strangersCamps: {
                      ...value.strangersCamps,
                      steps: value.strangersCamps.steps.map((item, i) =>
                        i === idx ? { ...item, detail: e.target.value } : item,
                      ),
                    },
                  })
                }
                placeholder="Step detail"
                className="border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <button
                type="button"
                disabled={value.strangersCamps.steps.length <= 1}
                onClick={() =>
                  onChange({
                    ...value,
                    strangersCamps: {
                      ...value.strangersCamps,
                      steps: value.strangersCamps.steps
                        .filter((_, i) => i !== idx)
                        .map((item, i) => ({ ...item, step: String(i + 1) })),
                    },
                  })
                }
                className="border border-black px-3 py-1.5 text-xs disabled:opacity-40"
              >
                Remove Step
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                strangersCamps: {
                  ...value.strangersCamps,
                  steps: [
                    ...value.strangersCamps.steps,
                    { step: String(value.strangersCamps.steps.length + 1), title: "", detail: "" },
                  ],
                },
              })
            }
            className="border border-black px-3 py-1.5 text-xs font-bold"
          >
            + Add Step
          </button>
        </div>
        <div className="grid gap-4 border-t border-black pt-4 md:grid-cols-4">
          <input
            type="text"
            value={value.strangersCamps.primaryCtaLabel}
            onChange={(e) =>
              onChange({
                ...value,
                strangersCamps: { ...value.strangersCamps, primaryCtaLabel: e.target.value },
              })
            }
            placeholder="Primary CTA label"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.strangersCamps.primaryCtaHref}
            onChange={(e) =>
              onChange({
                ...value,
                strangersCamps: { ...value.strangersCamps, primaryCtaHref: e.target.value },
              })
            }
            placeholder="Primary CTA link"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.strangersCamps.secondaryCtaLabel}
            onChange={(e) =>
              onChange({
                ...value,
                strangersCamps: { ...value.strangersCamps, secondaryCtaLabel: e.target.value },
              })
            }
            placeholder="Secondary CTA label"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.strangersCamps.secondaryCtaHref}
            onChange={(e) =>
              onChange({
                ...value,
                strangersCamps: { ...value.strangersCamps, secondaryCtaHref: e.target.value },
              })
            }
            placeholder="Secondary CTA link"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </fieldset>

      {/* 07 Meet Sonnet */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          07 / Meet Sonnet Section
        </legend>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Heading *</label>
            <input
              type="text"
              value={value.meetSonnet.heading}
              onChange={(e) =>
                onChange({
                  ...value,
                  meetSonnet: { ...value.meetSonnet, heading: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Lead Quote *</label>
            <input
              type="text"
              value={value.meetSonnet.leadQuote}
              onChange={(e) =>
                onChange({
                  ...value,
                  meetSonnet: { ...value.meetSonnet, leadQuote: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Founder Story Paragraphs * (one per line)
          </label>
          <textarea
            rows={4}
            value={value.meetSonnet.story.join("\n")}
            onChange={(e) =>
              onChange({
                ...value,
                meetSonnet: { ...value.meetSonnet, story: e.target.value.split("\n") },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Key Points * (one per line)
          </label>
          <textarea
            rows={4}
            value={value.meetSonnet.keyPoints.join("\n")}
            onChange={(e) =>
              onChange({
                ...value,
                meetSonnet: { ...value.meetSonnet, keyPoints: e.target.value.split("\n") },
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
              value={value.meetSonnet.portraitImage}
              onChange={(e) =>
                onChange({
                  ...value,
                  meetSonnet: { ...value.meetSonnet, portraitImage: e.target.value },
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
              value={value.meetSonnet.portraitAlt}
              onChange={(e) =>
                onChange({
                  ...value,
                  meetSonnet: { ...value.meetSonnet, portraitAlt: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {err("meetSonnet.portraitAlt") && (
              <p className="mt-1 text-xs font-bold">Error: {err("meetSonnet.portraitAlt")}</p>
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
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">CTA Label *</label>
            <input
              type="text"
              value={value.meetSonnet.ctaLabel}
              onChange={(e) =>
                onChange({
                  ...value,
                  meetSonnet: { ...value.meetSonnet, ctaLabel: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">CTA Link *</label>
            <input
              type="text"
              value={value.meetSonnet.ctaHref}
              onChange={(e) =>
                onChange({
                  ...value,
                  meetSonnet: { ...value.meetSonnet, ctaHref: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>
      </fieldset>

      {/* 08 Why Travel With Us */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          08 / Why Travel With Us ({value.whyTravelWithUs.reasons.length} Reasons)
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Section Heading *</label>
          <input
            type="text"
            value={value.whyTravelWithUs.heading}
            onChange={(e) =>
              onChange({
                ...value,
                whyTravelWithUs: { ...value.whyTravelWithUs, heading: e.target.value },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        {value.whyTravelWithUs.reasons.map((r, idx) => (
          <div key={idx} className="grid gap-2 border border-black p-3 md:grid-cols-3">
            <input
              type="text"
              value={r.title}
              onChange={(e) =>
                onChange({
                  ...value,
                  whyTravelWithUs: {
                    ...value.whyTravelWithUs,
                    reasons: value.whyTravelWithUs.reasons.map((item, i) =>
                      i === idx ? { ...item, title: e.target.value } : item,
                    ),
                  },
                })
              }
              placeholder="Reason title *"
              className="border border-black bg-white px-3 py-1.5 text-sm text-black"
            />
            <input
              type="text"
              value={r.description}
              onChange={(e) =>
                onChange({
                  ...value,
                  whyTravelWithUs: {
                    ...value.whyTravelWithUs,
                    reasons: value.whyTravelWithUs.reasons.map((item, i) =>
                      i === idx ? { ...item, description: e.target.value } : item,
                    ),
                  },
                })
              }
              placeholder="Reason description *"
              className="border border-black bg-white px-3 py-1.5 text-sm text-black"
            />
            <button
              type="button"
              disabled={value.whyTravelWithUs.reasons.length <= 1}
              onClick={() =>
                onChange({
                  ...value,
                  whyTravelWithUs: {
                    ...value.whyTravelWithUs,
                    reasons: value.whyTravelWithUs.reasons.filter((_, i) => i !== idx),
                  },
                })
              }
              className="border border-black px-3 py-1.5 text-xs disabled:opacity-40"
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              whyTravelWithUs: {
                ...value.whyTravelWithUs,
                reasons: [...value.whyTravelWithUs.reasons, { title: "", description: "" }],
              },
            })
          }
          className="border border-black px-3 py-1.5 text-xs font-bold"
        >
          + Add Reason
        </button>
      </fieldset>

      {/* 09 Destinations */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          09 / Destinations Across India ({value.destinations.groups.length} Regions)
        </legend>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Section Heading *</label>
            <input
              type="text"
              value={value.destinations.heading}
              onChange={(e) =>
                onChange({
                  ...value,
                  destinations: { ...value.destinations, heading: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">CTA Label *</label>
            <input
              type="text"
              value={value.destinations.ctaLabel}
              onChange={(e) =>
                onChange({
                  ...value,
                  destinations: { ...value.destinations, ctaLabel: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">CTA Link *</label>
            <input
              type="text"
              value={value.destinations.ctaHref}
              onChange={(e) =>
                onChange({
                  ...value,
                  destinations: { ...value.destinations, ctaHref: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>

        <div className="space-y-4">
          {value.destinations.groups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-3 border border-black p-4">
              <div className="flex items-center justify-between text-xs">
                <strong>Region #{gIdx + 1}</strong>
                {value.destinations.groups.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        destinations: {
                          ...value.destinations,
                          groups: value.destinations.groups.filter((_, i) => i !== gIdx),
                        },
                      })
                    }
                    className="border border-black px-2 py-0.5"
                  >
                    Remove Region
                  </button>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  type="text"
                  value={group.region}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      destinations: {
                        ...value.destinations,
                        groups: value.destinations.groups.map((g, i) =>
                          i === gIdx ? { ...g, region: e.target.value } : g,
                        ),
                      },
                    })
                  }
                  placeholder="Region name *"
                  className="border border-black bg-white px-3 py-1.5 text-sm text-black"
                />
                <input
                  type="text"
                  value={group.description}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      destinations: {
                        ...value.destinations,
                        groups: value.destinations.groups.map((g, i) =>
                          i === gIdx ? { ...g, description: e.target.value } : g,
                        ),
                      },
                    })
                  }
                  placeholder="Region description *"
                  className="border border-black bg-white px-3 py-1.5 text-sm text-black"
                />
              </div>

              <div className="space-y-2 border-t border-black pt-3">
                <p className="text-xs font-bold uppercase">Places ({group.places.length})</p>
                {group.places.map((place, pIdx) => (
                  <div key={pIdx} className="grid gap-2 md:grid-cols-3">
                    <input
                      type="text"
                      value={place.name}
                      onChange={(e) =>
                        onChange({
                          ...value,
                          destinations: {
                            ...value.destinations,
                            groups: value.destinations.groups.map((g, i) =>
                              i === gIdx
                                ? {
                                    ...g,
                                    places: g.places.map((p, j) =>
                                      j === pIdx ? { ...p, name: e.target.value } : p,
                                    ),
                                  }
                                : g,
                            ),
                          },
                        })
                      }
                      placeholder="Place name *"
                      className="border border-black bg-white px-2 py-1 text-xs text-black"
                    />
                    <input
                      type="text"
                      value={place.highlight}
                      onChange={(e) =>
                        onChange({
                          ...value,
                          destinations: {
                            ...value.destinations,
                            groups: value.destinations.groups.map((g, i) =>
                              i === gIdx
                                ? {
                                    ...g,
                                    places: g.places.map((p, j) =>
                                      j === pIdx ? { ...p, highlight: e.target.value } : p,
                                    ),
                                  }
                                : g,
                            ),
                          },
                        })
                      }
                      placeholder="Highlight text *"
                      className="border border-black bg-white px-2 py-1 text-xs text-black"
                    />
                    <button
                      type="button"
                      disabled={group.places.length <= 1}
                      onClick={() =>
                        onChange({
                          ...value,
                          destinations: {
                            ...value.destinations,
                            groups: value.destinations.groups.map((g, i) =>
                              i === gIdx
                                ? { ...g, places: g.places.filter((_, j) => j !== pIdx) }
                                : g,
                            ),
                          },
                        })
                      }
                      className="border border-black px-2 py-1 text-xs disabled:opacity-40"
                    >
                      Remove Place
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      destinations: {
                        ...value.destinations,
                        groups: value.destinations.groups.map((g, i) =>
                          i === gIdx
                            ? { ...g, places: [...g.places, { name: "", highlight: "" }] }
                            : g,
                        ),
                      },
                    })
                  }
                  className="border border-black px-2 py-1 text-xs font-bold"
                >
                  + Add Place
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              destinations: {
                ...value.destinations,
                groups: [
                  ...value.destinations.groups,
                  { region: "", description: "", places: [{ name: "", highlight: "" }] },
                ],
              },
            })
          }
          className="border border-black px-3 py-1.5 text-xs font-bold"
        >
          + Add Region
        </button>
      </fieldset>

      {/* 10 Testimonials */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          10 / Customer Testimonials ({value.testimonials.items.length})
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Section Heading *</label>
          <input
            type="text"
            value={value.testimonials.heading}
            onChange={(e) =>
              onChange({
                ...value,
                testimonials: { ...value.testimonials, heading: e.target.value },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        {value.testimonials.items.map((t, idx) => (
          <div key={t.id} className="space-y-2 border border-black p-3">
            <div className="grid gap-2 md:grid-cols-3">
              <input
                type="text"
                value={t.customerName}
                onChange={(e) =>
                  onChange({
                    ...value,
                    testimonials: {
                      ...value.testimonials,
                      items: value.testimonials.items.map((item, i) =>
                        i === idx ? { ...item, customerName: e.target.value } : item,
                      ),
                    },
                  })
                }
                placeholder="Customer name *"
                className="border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <input
                type="text"
                value={t.tripReference}
                onChange={(e) =>
                  onChange({
                    ...value,
                    testimonials: {
                      ...value.testimonials,
                      items: value.testimonials.items.map((item, i) =>
                        i === idx ? { ...item, tripReference: e.target.value } : item,
                      ),
                    },
                  })
                }
                placeholder="Trip name *"
                className="border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <button
                type="button"
                disabled={value.testimonials.items.length <= 1}
                onClick={() =>
                  onChange({
                    ...value,
                    testimonials: {
                      ...value.testimonials,
                      items: value.testimonials.items.filter((_, i) => i !== idx),
                    },
                  })
                }
                className="border border-black px-3 py-1.5 text-xs disabled:opacity-40"
              >
                Remove Testimonial
              </button>
            </div>
            <textarea
              rows={2}
              value={t.review}
              onChange={(e) =>
                onChange({
                  ...value,
                  testimonials: {
                    ...value.testimonials,
                    items: value.testimonials.items.map((item, i) =>
                      i === idx ? { ...item, review: e.target.value } : item,
                    ),
                  },
                })
              }
              placeholder="Customer review *"
              className="w-full border border-black bg-white px-3 py-1.5 text-sm text-black"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              testimonials: {
                ...value.testimonials,
                items: [
                  ...value.testimonials.items,
                  { id: `t-${Date.now()}`, customerName: "", tripReference: "", review: "" },
                ],
              },
            })
          }
          className="border border-black px-3 py-1.5 text-xs font-bold"
        >
          + Add Testimonial
        </button>
      </fieldset>

      {/* 11 Travel Moments */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          11 / Travel Moments ({value.travelMoments.items.length})
        </legend>
        <div className="grid gap-4 md:grid-cols-2">
          <input
            type="text"
            value={value.travelMoments.heading}
            onChange={(e) =>
              onChange({
                ...value,
                travelMoments: { ...value.travelMoments, heading: e.target.value },
              })
            }
            placeholder="Heading"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.travelMoments.description}
            onChange={(e) =>
              onChange({
                ...value,
                travelMoments: { ...value.travelMoments, description: e.target.value },
              })
            }
            placeholder="Short description"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        {value.travelMoments.items.map((m, idx) => (
          <div key={m.id} className="grid gap-2 border border-black p-3 md:grid-cols-4">
            <select
              value={m.type}
              onChange={(e) =>
                onChange({
                  ...value,
                  travelMoments: {
                    ...value.travelMoments,
                    items: value.travelMoments.items.map((item, i) =>
                      i === idx ? { ...item, type: e.target.value as "Photo" | "Video" } : item,
                    ),
                  },
                })
              }
              className="border border-black bg-white px-2 py-1.5 text-sm text-black"
            >
              <option value="Photo">Photo</option>
              <option value="Video">Video</option>
            </select>
            <input
              type="text"
              value={m.title}
              onChange={(e) =>
                onChange({
                  ...value,
                  travelMoments: {
                    ...value.travelMoments,
                    items: value.travelMoments.items.map((item, i) =>
                      i === idx ? { ...item, title: e.target.value } : item,
                    ),
                  },
                })
              }
              placeholder="Moment caption *"
              className="border border-black bg-white px-3 py-1.5 text-sm text-black"
            />
            <input
              type="text"
              value={m.location}
              onChange={(e) =>
                onChange({
                  ...value,
                  travelMoments: {
                    ...value.travelMoments,
                    items: value.travelMoments.items.map((item, i) =>
                      i === idx ? { ...item, location: e.target.value } : item,
                    ),
                  },
                })
              }
              placeholder="Location *"
              className="border border-black bg-white px-3 py-1.5 text-sm text-black"
            />
            <button
              type="button"
              disabled={value.travelMoments.items.length <= 1}
              onClick={() =>
                onChange({
                  ...value,
                  travelMoments: {
                    ...value.travelMoments,
                    items: value.travelMoments.items.filter((_, i) => i !== idx),
                  },
                })
              }
              className="border border-black px-3 py-1.5 text-xs disabled:opacity-40"
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              travelMoments: {
                ...value.travelMoments,
                items: [
                  ...value.travelMoments.items,
                  { id: `m-${Date.now()}`, type: "Photo", title: "", location: "" },
                ],
              },
            })
          }
          className="border border-black px-3 py-1.5 text-xs font-bold"
        >
          + Add Travel Moment
        </button>
      </fieldset>

      {/* 13 Final CTA */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          13 / Final CTA Section
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Heading *</label>
          <input
            type="text"
            value={value.finalCta.heading}
            onChange={(e) =>
              onChange({ ...value, finalCta: { ...value.finalCta, heading: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Description *</label>
          <textarea
            rows={2}
            value={value.finalCta.description}
            onChange={(e) =>
              onChange({ ...value, finalCta: { ...value.finalCta, description: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <input
            type="text"
            value={value.finalCta.primaryCtaLabel}
            onChange={(e) =>
              onChange({
                ...value,
                finalCta: { ...value.finalCta, primaryCtaLabel: e.target.value },
              })
            }
            placeholder="Primary CTA label"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.finalCta.primaryCtaHref}
            onChange={(e) =>
              onChange({
                ...value,
                finalCta: { ...value.finalCta, primaryCtaHref: e.target.value },
              })
            }
            placeholder="Primary CTA link"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.finalCta.secondaryCtaLabel}
            onChange={(e) =>
              onChange({
                ...value,
                finalCta: { ...value.finalCta, secondaryCtaLabel: e.target.value },
              })
            }
            placeholder="Secondary CTA label"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.finalCta.secondaryCtaHref}
            onChange={(e) =>
              onChange({
                ...value,
                finalCta: { ...value.finalCta, secondaryCtaHref: e.target.value },
              })
            }
            placeholder="Secondary CTA link"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.finalCta.whatsappCtaLabel}
            onChange={(e) =>
              onChange({
                ...value,
                finalCta: { ...value.finalCta, whatsappCtaLabel: e.target.value },
              })
            }
            placeholder="WhatsApp CTA label"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            value={value.finalCta.whatsappCtaHref}
            onChange={(e) =>
              onChange({
                ...value,
                finalCta: { ...value.finalCta, whatsappCtaHref: e.target.value },
              })
            }
            placeholder="WhatsApp CTA link"
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </fieldset>
    </div>
  );
}
