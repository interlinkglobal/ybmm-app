/** Exactly the institutional mail domain, not a suffix or subdomain. */
export function isUfhEmail(email: string): boolean {
  return /^[^@\s]+@ufh\.ac\.za$/i.test(email.trim());
}
