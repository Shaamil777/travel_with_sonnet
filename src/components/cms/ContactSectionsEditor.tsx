"use client";

import type { ContactPageContent } from "@/types/cmsPage";

interface ContactSectionsEditorProps {
  value: ContactPageContent;
  onChange: (next: ContactPageContent) => void;
  errors: Record<string, string>;
}

export function ContactSectionsEditor({
  value,
  onChange,
  errors,
}: ContactSectionsEditorProps) {
  const err = (path: string) => errors[`contactContent.${path}`];

  return (
    <div className="space-y-6">
      {/* 01 Contact Intro */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          01 / Contact Introduction
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Heading *</label>
          <input
            type="text"
            value={value.intro.heading}
            onChange={(e) =>
              onChange({ ...value, intro: { ...value.intro, heading: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {err("intro.heading") && (
            <p className="mt-1 text-xs font-bold">Error: {err("intro.heading")}</p>
          )}
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Description *</label>
          <textarea
            rows={3}
            value={value.intro.description}
            onChange={(e) =>
              onChange({ ...value, intro: { ...value.intro, description: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {err("intro.description") && (
            <p className="mt-1 text-xs font-bold">Error: {err("intro.description")}</p>
          )}
        </div>
      </fieldset>

      {/* 02 Direct Contact Channels */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          02 / Direct Contact Channels &amp; Social Links
        </legend>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Section Heading *</label>
          <input
            type="text"
            value={value.channels.heading}
            onChange={(e) =>
              onChange({ ...value, channels: { ...value.channels, heading: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">WhatsApp Link *</label>
            <input
              type="text"
              value={value.channels.whatsappHref}
              onChange={(e) =>
                onChange({
                  ...value,
                  channels: { ...value.channels, whatsappHref: e.target.value },
                })
              }
              placeholder="https://wa.me/91XXXXXXXXXX"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {err("channels.whatsappHref") && (
              <p className="mt-1 text-xs font-bold">Error: {err("channels.whatsappHref")}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">WhatsApp CTA Label *</label>
            <input
              type="text"
              value={value.channels.whatsappCtaLabel}
              onChange={(e) =>
                onChange({
                  ...value,
                  channels: { ...value.channels, whatsappCtaLabel: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Phone Number *</label>
            <input
              type="text"
              value={value.channels.phoneNumber}
              onChange={(e) =>
                onChange({
                  ...value,
                  channels: { ...value.channels, phoneNumber: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {err("channels.phoneNumber") && (
              <p className="mt-1 text-xs font-bold">Error: {err("channels.phoneNumber")}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Email Address *</label>
            <input
              type="email"
              value={value.channels.emailAddress}
              onChange={(e) =>
                onChange({
                  ...value,
                  channels: { ...value.channels, emailAddress: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {err("channels.emailAddress") && (
              <p className="mt-1 text-xs font-bold">Error: {err("channels.emailAddress")}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Phone Note</label>
            <input
              type="text"
              value={value.channels.phoneNote}
              onChange={(e) =>
                onChange({ ...value, channels: { ...value.channels, phoneNote: e.target.value } })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Email Note</label>
            <input
              type="text"
              value={value.channels.emailNote}
              onChange={(e) =>
                onChange({ ...value, channels: { ...value.channels, emailNote: e.target.value } })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Business Location / Service Area *
          </label>
          <input
            type="text"
            value={value.channels.locationText}
            onChange={(e) =>
              onChange({ ...value, channels: { ...value.channels, locationText: e.target.value } })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {err("channels.locationText") && (
            <p className="mt-1 text-xs font-bold">Error: {err("channels.locationText")}</p>
          )}
        </div>

        {/* Social Links */}
        <div className="space-y-2 border-t border-black pt-4">
          <p className="text-xs font-bold uppercase">Social Media Links</p>
          {value.channels.socialLinks.map((social, idx) => (
            <div key={idx} className="grid gap-2 md:grid-cols-3">
              <input
                type="text"
                value={social.label}
                onChange={(e) =>
                  onChange({
                    ...value,
                    channels: {
                      ...value.channels,
                      socialLinks: value.channels.socialLinks.map((s, i) =>
                        i === idx ? { ...s, label: e.target.value } : s,
                      ),
                    },
                  })
                }
                placeholder="Platform (e.g. Instagram)"
                className="border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <input
                type="text"
                value={social.href}
                onChange={(e) =>
                  onChange({
                    ...value,
                    channels: {
                      ...value.channels,
                      socialLinks: value.channels.socialLinks.map((s, i) =>
                        i === idx ? { ...s, href: e.target.value } : s,
                      ),
                    },
                  })
                }
                placeholder="https://instagram.com/..."
                className="border border-black bg-white px-3 py-1.5 text-sm text-black"
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    channels: {
                      ...value.channels,
                      socialLinks: value.channels.socialLinks.filter((_, i) => i !== idx),
                    },
                  })
                }
                className="border border-black px-3 py-1.5 text-xs"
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
                channels: {
                  ...value.channels,
                  socialLinks: [...value.channels.socialLinks, { label: "", href: "https://" }],
                },
              })
            }
            className="border border-black px-3 py-1.5 text-xs font-bold"
          >
            + Add Social Link
          </button>
        </div>
      </fieldset>

      {/* 03 Enquiry Form Section Copy */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          03 / Enquiry Form Section (Form Fields Are System-Managed)
        </legend>
        <p className="text-xs">
          Note: The 7 enquiry form fields (Name, Phone/WhatsApp, Email, Destination, Dates,
          Travellers, Requirements) are system-managed for CRM lead capture. Edit the surrounding
          heading, instructions, and button label here.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Form Heading *</label>
            <input
              type="text"
              value={value.formSection.heading}
              onChange={(e) =>
                onChange({
                  ...value,
                  formSection: { ...value.formSection, heading: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Submit Button Label *</label>
            <input
              type="text"
              value={value.formSection.submitLabel}
              onChange={(e) =>
                onChange({
                  ...value,
                  formSection: { ...value.formSection, submitLabel: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Form Description *</label>
          <textarea
            rows={2}
            value={value.formSection.description}
            onChange={(e) =>
              onChange({
                ...value,
                formSection: { ...value.formSection, description: e.target.value },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </fieldset>

      {/* 04 Map & Service Area */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          04 / Operating Address &amp; Map Link
        </legend>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Map Section Heading *</label>
            <input
              type="text"
              value={value.mapSection.heading}
              onChange={(e) =>
                onChange({
                  ...value,
                  mapSection: { ...value.mapSection, heading: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Google Maps URL *</label>
            <input
              type="text"
              value={value.mapSection.mapHref}
              onChange={(e) =>
                onChange({
                  ...value,
                  mapSection: { ...value.mapSection, mapHref: e.target.value },
                })
              }
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {err("mapSection.mapHref") && (
              <p className="mt-1 text-xs font-bold">Error: {err("mapSection.mapHref")}</p>
            )}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Service Area Note *</label>
          <input
            type="text"
            value={value.mapSection.serviceAreaNote}
            onChange={(e) =>
              onChange({
                ...value,
                mapSection: { ...value.mapSection, serviceAreaNote: e.target.value },
              })
            }
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </fieldset>
    </div>
  );
}
