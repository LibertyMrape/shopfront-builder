/** Build a wa.me link. With a phone number it opens that chat; without, the share picker. */
export function whatsappShareLink(text: string, phone?: string): string {
  const digits = phone?.replace(/\D/g, "");
  return `https://wa.me/${digits ?? ""}?text=${encodeURIComponent(text)}`;
}
