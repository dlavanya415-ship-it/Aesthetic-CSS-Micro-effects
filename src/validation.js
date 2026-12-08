const ALLOWED_TITLE_REGEX = /^[a-zA-Z0-9\s.,:&()/-]+$/;
const SEMVER_REGEX = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const ALLOWED_AUTHOR_REGEX = /^[a-zA-Z\s.'-]+$/;
const FORBIDDEN_SUMMARY_REGEX = /[<>]/;
const VALID_CHANNELS = new Set(['Production', 'Staging', 'Beta']);
const VALID_CATEGORIES = new Set(['Feature', 'Improvement', 'Fix', 'Breaking']);

export const FIELD_ORDER = ['title', 'version', 'channel', 'category', 'author', 'summary'];

/**
 * Validates a single release composer field before any state mutation occurs.
 * Returns empty string when valid, or a descriptive inline error message.
 */
export function validateField(name, rawValue, context = {}) {
  const value = typeof rawValue === 'string' ? rawValue.trim() : '';

  switch (name) {
    case 'title': {
      if (!value) {
        return 'Release title is required.';
      }
      if (value.length < 6) {
        return `Title must be at least 6 characters (${value.length}/6).`;
      }
      if (value.length > 80) {
        return `Title cannot exceed 80 characters (${value.length}/80).`;
      }
      if (!ALLOWED_TITLE_REGEX.test(value)) {
        return 'Only letters, numbers, spaces, and basic punctuation (.,:&()/-) are allowed.';
      }
      return '';
    }

    case 'version': {
      if (!value) {
        return 'Version tag is required.';
      }
      if (value.length > 20) {
        return 'Version tag must be 20 characters or fewer.';
      }
      if (!SEMVER_REGEX.test(value)) {
        return 'Use semantic format vMAJOR.MINOR.PATCH (for example, v2.15.0).';
      }
      if (Array.isArray(context.existingVersions)) {
        const duplicate = context.existingVersions.some(
          (v) => v.toLowerCase() === value.toLowerCase()
        );
        if (duplicate) {
          return `Version ${value} already exists in the release log.`;
        }
      }
      return '';
    }

    case 'channel': {
      if (!value || !VALID_CHANNELS.has(value)) {
        return 'Select a valid deployment channel.';
      }
      return '';
    }

    case 'category': {
      if (!value || !VALID_CATEGORIES.has(value)) {
        return 'Choose a change category before publishing.';
      }
      return '';
    }

    case 'author': {
      if (!value) {
        return 'Release owner name is required.';
      }
      if (value.length < 2) {
        return 'Release owner must be at least 2 characters.';
      }
      if (value.length > 40) {
        return 'Release owner cannot exceed 40 characters.';
      }
      if (!ALLOWED_AUTHOR_REGEX.test(value)) {
        return 'Only letters, spaces, periods, apostrophes, and hyphens are allowed.';
      }
      return '';
    }

    case 'summary': {
      if (!value) {
        return 'Release summary is required.';
      }
      if (value.length < 20) {
        return `Summary must be at least 20 characters (${value.length}/20).`;
      }
      if (value.length > 320) {
        return `Summary cannot exceed 320 characters (${value.length}/320).`;
      }
      if (FORBIDDEN_SUMMARY_REGEX.test(value) || /[\u0000-\u001f]/.test(value)) {
        return 'Angle brackets (< >) and control characters are not allowed.';
      }
      return '';
    }

    default:
      return '';
  }
}

export function validateReleaseForm(values, context = {}) {
  const errors = {};
  let firstInvalidField = null;

  for (const field of FIELD_ORDER) {
    const error = validateField(field, values[field], context);
    if (error) {
      errors[field] = error;
      if (!firstInvalidField) {
        firstInvalidField = field;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstInvalidField,
  };
}
