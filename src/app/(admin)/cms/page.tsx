import type { Metadata } from "next";
import Link from "next/link";
import { readCmsStore } from "@/lib/cmsStore";

export const instant = false;

export const metadata: Metadata = {
  title: "CMS Dashboard | Travel with Sonnet",
  description: "Admin content management dashboard for Travel with Sonnet.",
};

export default async function CmsDashboardPage() {
  const store = await readCmsStore();

  const stats = [
    { label: "Manageable Pages", count: store.pages.length, href: "/cms/pages" },
    { label: "Travel Packages", count: store.packages.length, href: "/cms/packages" },
    { label: "Blog Posts", count: store.blogPosts.length, href: "/cms/blog" },
    { label: "Hero Banners", count: store.banners.length, href: "/cms/banners" },
    { label: "Media Assets", count: store.media.length, href: "/cms/media" },
  ];

  return (
    <div className="space-y-8 bg-white text-black">
      <section className="border-b border-black pb-6">
        <p className="text-xs uppercase tracking-wider">01 / CMS Dashboard</p>
        <h1 className="mt-1 text-3xl font-bold">Welcome, Admin (Sonnet)</h1>
        <p className="mt-2 max-w-2xl text-sm">
          Manage public website pages, travel packages, blog articles, hero banners, media assets,
          and SEO metadata from one place. All changes persist and update the live website
          immediately.
        </p>
      </section>

      <section aria-labelledby="cms-stats-heading">
        <h2 id="cms-stats-heading" className="mb-4 text-lg font-bold">
          Quick Stats
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map((stat) => (
            <Link key={stat.label} href={stat.href} className="block border border-black p-4">
              <p className="text-xs uppercase">{stat.label}</p>
              <p className="mt-2 text-3xl font-bold">{stat.count}</p>
              <p className="mt-2 text-xs underline">Manage →</p>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="cms-actions-heading" className="border border-black p-5">
        <h2 id="cms-actions-heading" className="mb-4 text-lg font-bold">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/cms/packages/new" className="border border-black px-4 py-2 font-bold">
            + Add Travel Package
          </Link>
          <Link href="/cms/blog/new" className="border border-black px-4 py-2 font-bold">
            + Add Blog Post
          </Link>
          <Link href="/cms/pages/home/edit" className="border border-black px-4 py-2">
            Edit Homepage Content
          </Link>
          <Link href="/cms/banners" className="border border-black px-4 py-2">
            Manage Hero Banners
          </Link>
          <Link href="/cms/media" className="border border-black px-4 py-2">
            Open Media Library
          </Link>
        </div>
      </section>

      <section aria-labelledby="cms-activity-heading">
        <h2 id="cms-activity-heading" className="mb-4 text-lg font-bold">
          Recent CMS Activity
        </h2>
        <div className="overflow-x-auto border border-black">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-black">
                <th className="p-3 font-bold">Action</th>
                <th className="p-3 font-bold">Item</th>
                <th className="p-3 font-bold">User</th>
                <th className="p-3 font-bold">When</th>
              </tr>
            </thead>
            <tbody>
              {store.activity.map((item) => (
                <tr key={item.id} className="border-b border-black last:border-b-0">
                  <td className="p-3 font-medium">{item.action}</td>
                  <td className="p-3">{item.target}</td>
                  <td className="p-3">{item.actor}</td>
                  <td className="p-3 text-xs">{item.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
