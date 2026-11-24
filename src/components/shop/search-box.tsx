import Form from "next/form";
import { Search } from "lucide-react";

export function SearchBox({ id }: { id: string }) {
  return (
    <Form action="/products" role="search" className="relative w-full max-w-xl">
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input
        id={id}
        name="q"
        type="search"
        placeholder="প্রোডাক্ট খুঁজুন… (e.g. brush, light, skimmer)"
        className="h-10 w-full rounded-md border border-input bg-muted/60 pr-11 pl-3.5 text-base outline-none sm:text-sm placeholder:text-muted-foreground focus:border-ring focus:bg-white focus:ring-3 focus:ring-ring/20"
      />
      <button
        type="submit"
        className="absolute top-1 right-1 grid size-8 place-items-center rounded-sm bg-ocean text-white hover:bg-ocean-deep"
        aria-label="Search"
      >
        <Search className="size-4" />
      </button>
    </Form>
  );
}
