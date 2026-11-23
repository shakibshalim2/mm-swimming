import { z } from "zod";
import { normalizeBdPhone } from "@/lib/format";

const id = z.string().regex(/^\d{1,9}$/, "নির্বাচন করুন");

// Invisible/control characters: C0 controls (except tab and line breaks), DEL,
// zero-width spaces and direction marks, line/paragraph separators, BOM
const INVISIBLE_RANGES: [number, number][] = [
  [0x00, 0x08],
  [0x0b, 0x0c],
  [0x0e, 0x1f],
  [0x7f, 0x7f],
  [0x200b, 0x200f],
  [0x2028, 0x2029],
  [0xfeff, 0xfeff],
];
const ch = (n: number) => String.fromCharCode(n);
const INVISIBLE = new RegExp(`[${INVISIBLE_RANGES.map(([a, b]) => `${ch(a)}-${ch(b)}`).join("")}]`, "g");

/** Removes invisible control characters (keeps normal line breaks) and trims. */
export function cleanText(value: string): string {
  return value.replace(INVISIBLE, "").trim();
}

const hasLetter = (v: string) => /\p{L}/u.test(v);

/** Checkout form fields (all strings, as they come from the form). */
export const checkoutFormSchema = z.object({
  name: z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(2, "নাম লিখুন")
        .max(100, "নাম অনেক বড়")
        .refine(hasLetter, "সঠিক নাম লিখুন"),
    ),
  phone: z
    .string()
    .trim()
    .max(30, "সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)")
    .refine((v) => normalizeBdPhone(v) !== null, "সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)"),
  email: z.union([z.literal(""), z.email("সঠিক ইমেইল দিন").max(150, "ইমেইল অনেক বড়")]),
  cityId: id,
  zoneId: id,
  areaId: z.union([z.literal(""), id]),
  address: z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(5, "পূর্ণ ঠিকানা লিখুন")
        .max(200, "ঠিকানা অনেক বড় (২০০ অক্ষরের মধ্যে লিখুন)")
        .refine(hasLetter, "সঠিক ঠিকানা লিখুন (বাসা, রোড, এলাকা)"),
    ),
  note: z.string().transform(cleanText).pipe(z.string().max(500, "নোট অনেক বড়")),
  // Hidden field. Real visitors leave it empty; spam bots fill it in.
  website: z.string().max(0, "অর্ডার করা যায়নি। আবার চেষ্টা করুন।"),
});

export type CheckoutFormInput = z.input<typeof checkoutFormSchema>;
export type CheckoutFormValues = z.output<typeof checkoutFormSchema>;

export const orderItemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().nullable(),
  quantity: z.number().int().min(1).max(99),
});

export const placeOrderSchema = checkoutFormSchema.extend({
  items: z
    .array(orderItemSchema)
    .min(1, "কার্ট খালি")
    .max(50, "একসাথে সর্বোচ্চ ৫০ ধরনের প্রোডাক্ট অর্ডার করা যায়"),
});

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;
