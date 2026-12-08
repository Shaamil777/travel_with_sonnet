import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-6 text-black">
      <div className="max-w-lg border border-black p-8 text-center">
        <p className="text-xs uppercase tracking-wider">404 / Page Not Found</p>
        <h1 className="mt-2 text-3xl font-bold">This page could not be found.</h1>
        <p className="mt-3 text-sm leading-relaxed">
          The page, travel package, or blog article you requested does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
          <Link href="/" className="border border-black px-4 py-2 font-bold">
            Go Home
          </Link>
          <Link href="/packages" className="border border-black px-4 py-2">
            Explore Packages
          </Link>
          <Link href="/blog" className="border border-black px-4 py-2">
            Read Blog
          </Link>
          <Link href="/contact" className="border border-black px-4 py-2">
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}
