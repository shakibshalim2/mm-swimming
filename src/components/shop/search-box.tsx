import Form from "next/form";
import { Search } from "lucide-react";

export function SearchBox({ id }: { id: string }) {
  return (
    <Form action="/products" role="search" className="relative w-full max-w-xl">
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        id={id}
        name="q"
        type="search"
        placeholder="প্রোডাক্ট খুঁজুন… (brush, light, skimmer)"
        className="h-11 w-full rounded-full border border-input bg-muted/70 pr-24 pl-11 text-base transition-colors outline-none placeholder:text-muted-foreground focus:border-ocean focus:bg-white focus:ring-3 focus:ring-ring/20 sm:text-sm"
      />
      <button
        type="submit"
        className="absolute top-1 right-1 h-9 rounded-full bg-ocean px-4 text-sm font-semibold text-white transition-colors hover:bg-ocean-deep"
      >
        খুঁজুন
      </button>
    </Form>
  );
}
