export interface PhoneCountry {
  code: string
  name: string
  dialCode: string
}

export interface PhoneNormalizationResult {
  input: string
  normalized: string | null
  valid: boolean
  error: string | null
}

export interface DetectedPhone {
  country: PhoneCountry
  local: string
}

/**
 * Why `checkPhoneNumber` refused a number:
 * - `empty`: nothing typed
 * - `characters`: something other than digits, a leading +, spaces, dashes, dots or brackets
 * - `length`: too few or too many digits for a whole number
 * - `country_code`: the digits after + start with 0
 * - `area_code`: a "+1" area code that is not in use (starts with 0 or 1, N11, N9X, 37X, 96X)
 * - `exchange`: the 3 digits after a "+1" area code are not in use (start with 0 or 1, N11)
 * - `fictional`: 555-0100 to 555-0199, set aside for films and books
 * - `premium`: a premium-rate 900 number
 * - `country`: a country outside `options.countries`
 */
export type PhoneCheckReason =
  | 'empty'
  | 'characters'
  | 'length'
  | 'country_code'
  | 'area_code'
  | 'exchange'
  | 'fictional'
  | 'premium'
  | 'country'

export interface PhoneCheckResult {
  valid: boolean
  /** The number in E.164 ("+14155550123"); only when `valid`. */
  e164: string | null
  reason: PhoneCheckReason | null
  /** Plain English for the person typing; null when `valid`. */
  message: string | null
}

export interface PhoneCheckOptions {
  /** ISO codes of the countries accepted (e.g. ["US", "CA"]). Leave out to accept any. */
  countries?: readonly string[]
}
