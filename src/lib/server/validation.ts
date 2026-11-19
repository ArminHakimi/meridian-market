import "server-only";

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function normalizeOrderNumber(orderNumber: string) {
  return orderNumber.trim().toUpperCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidOrderNumber(orderNumber: string) {
  return /^[\w-]{4,32}$/.test(orderNumber.trim());
}
