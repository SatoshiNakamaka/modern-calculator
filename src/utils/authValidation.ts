export interface PasswordChecks {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasSymbol: boolean;
}

export interface PasswordValidationResult {
  isValid: boolean;
  checks: PasswordChecks;
  errors: string[];
}

export function validateEmail(rawEmail: string): string | null {
  const email = rawEmail.trim();
  if (!email) {
    return 'Email address is required.';
  }
  if (email.includes(' ')) {
    return 'Email address cannot contain spaces.';
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return 'Enter a valid email address.';
  }

  const [localPart, domainPart] = parts;
  if (
    !localPart ||
    !domainPart ||
    !domainPart.includes('.') ||
    domainPart.startsWith('.') ||
    domainPart.endsWith('.')
  ) {
    return 'Enter a valid email address.';
  }

  return null;
}

export function checkPasswordRules(password: string): PasswordChecks {
  let hasUppercase = false;
  let hasLowercase = false;
  let hasSymbol = false;

  for (const ch of password) {
    if (ch >= 'A' && ch <= 'Z') {
      hasUppercase = true;
    } else if (ch >= 'a' && ch <= 'z') {
      hasLowercase = true;
    } else if (ch >= '0' && ch <= '9') {
      // Digits are allowed but do not satisfy the symbol requirement
    } else if (ch !== ' ' && ch !== '\t' && ch !== '\n') {
      hasSymbol = true;
    }
  }

  return {
    minLength: password.length >= 8,
    hasUppercase,
    hasLowercase,
    hasSymbol,
  };
}

export function validatePassword(password: string): PasswordValidationResult {
  const checks = checkPasswordRules(password);
  const errors: string[] = [];

  if (!checks.minLength) {
    errors.push('At least 8 characters.');
  }
  if (!checks.hasUppercase) {
    errors.push('At least 1 uppercase letter.');
  }
  if (!checks.hasLowercase) {
    errors.push('At least 1 lowercase letter.');
  }
  if (!checks.hasSymbol) {
    errors.push('At least 1 symbol (e.g., !@#\$%).');
  }

  return {
    isValid: errors.length === 0,
    checks,
    errors,
  };
}

export function doPasswordsMatch(
  password: string,
  confirmPassword: string
): boolean {
  return password === confirmPassword;
}
