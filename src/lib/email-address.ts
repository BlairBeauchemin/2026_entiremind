const LOCAL =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i;
const DOMAIN =
  /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,63}|xn--[a-z0-9-]+)$/i;

/**
 * Catches typing slips a looser check lets through, like "ana@gmail,.com" or
 * "ana@gmail..com". Those people would join and never hear from us.
 */
export function isValidEmail(value: string): boolean {
  const email = value.trim();
  const at = email.lastIndexOf("@");
  return (
    at > 0 && LOCAL.test(email.slice(0, at)) && DOMAIN.test(email.slice(at + 1))
  );
}
