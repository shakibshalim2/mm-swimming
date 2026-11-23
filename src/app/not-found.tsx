import Link from "next/link";

export default function NotFound() {
  return (
    <div className="bg-water grid min-h-screen place-items-center px-4 text-center text-white">
      <div>
        <p className="text-7xl font-extrabold text-aqua">404</p>
        <h1 className="mt-3 font-bangla text-2xl font-bold">পেজটি পাওয়া যায়নি</h1>
        <p className="mt-2 text-white/70">The page you are looking for does not exist.</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-md bg-white px-5 py-2.5 font-bold text-ocean-deep hover:bg-white/90"
        >
          MM Swimming Home
        </Link>
      </div>
    </div>
  );
}
