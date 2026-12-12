export const storePhone = '+51970811472';
export const storePhoneDisplay = storePhone.replace(/^(\+\d{2})(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3 $4');

export function storeWhatsApp(message?: string) {
  const url = `https://wa.me/${storePhone.slice(1)}`;
  return message ? `${url}?text=${encodeURIComponent(message)}` : url;
}
