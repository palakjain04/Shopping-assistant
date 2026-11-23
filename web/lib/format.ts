const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const inrShort = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** ₹3,080.00 (shop style) */
export const formatINR = (n: number) => inr.format(n);
/** ₹3,080 (chat / compact) */
export const formatINRShort = (n: number) => inrShort.format(n);

export const genderLabel = (g: string) => (g === "men" ? "Men" : g === "women" ? "Women" : "Unisex");

export const titleCase = (s: string) => s.replace(/(^|[\s-])\w/g, (m) => m.toUpperCase());
