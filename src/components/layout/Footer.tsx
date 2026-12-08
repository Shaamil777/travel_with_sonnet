import Link from "next/link";
import { SITE_DATA } from "@/data/site";
import { HOME_PAGE_DATA } from "@/data/home";

export function Footer() {
  return (
    <footer className="w-full border-t border-black bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <p className="mb-6 text-xs uppercase tracking-wider">{SITE_DATA.footer.sectionLabel}</p>

        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-2">
            <h2 className="text-base font-bold">{SITE_DATA.brandName}</h2>
            <p className="text-sm">{SITE_DATA.tagline}</p>
            <p className="text-sm">{SITE_DATA.centralIdea}</p>
            <p className="text-xs">{SITE_DATA.domain}</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold uppercase">{SITE_DATA.footer.navigationHeading}</h3>
            <ul className="space-y-1 text-sm">
              <li>
                <Link href="/" className="hover:underline">
                  {SITE_DATA.footer.homeLabel}
                </Link>
              </li>
              {SITE_DATA.navbar.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold uppercase">{SITE_DATA.footer.experiencesHeading}</h3>
            <ul className="space-y-1 text-sm">
              {HOME_PAGE_DATA.travelExperiences.items.map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/packages?category=${cat.slug}`} className="hover:underline">
                    {cat.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold uppercase">{SITE_DATA.footer.contactHeading}</h3>
            <ul className="space-y-1 text-sm">
              <li>
                Phone:{" "}
                <a href={SITE_DATA.phoneHref} className="hover:underline">
                  {SITE_DATA.phonePlaceholder}
                </a>
              </li>
              <li>
                Email:{" "}
                <a href={SITE_DATA.emailHref} className="hover:underline">
                  {SITE_DATA.emailPlaceholder}
                </a>
              </li>
              <li>
                <a
                  href={SITE_DATA.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {SITE_DATA.footer.whatsappLabel}
                </a>
              </li>
              <li>Location: {SITE_DATA.locationPlaceholder}</li>
            </ul>
            <div className="pt-2 text-sm">
              <p className="font-bold">{SITE_DATA.footer.socialHeading}</p>
              <div className="mt-1 flex flex-wrap gap-3 text-xs">
                {SITE_DATA.socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-black pt-4 text-xs">
          <p>
            © {new Date().getFullYear()} {SITE_DATA.brandName} ({SITE_DATA.domain}). All rights
            reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
