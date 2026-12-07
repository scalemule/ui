import type { PhoneCheckOptions, PhoneCheckReason, PhoneCheckResult, PhoneCountry } from './types'
import { phoneCountriesFor } from './countries'

/**
 * The plausibility check ScaleMule Auth runs before it texts a number
 * (scalemule-auth `normalize_phone`, `plus_one_shape`, `country_allowed`),
 * so an app can refuse a number before anything is sent.
 *
 * It does not prove that a number exists or is a mobile: only a text does.
 */

/** Typed input is short; anything longer is not a phone number (Auth: PHONE_MAX_CHARS). */
const PHONE_MAX_CHARS = 40

/**
 * Area codes of the "+1" numbering plan that are not the United States (with
 * its territories) or Canada (Auth: PLUS_ONE_ELSEWHERE). Texts to several of
 * them cost many times a United States text and they are the usual targets
 * of text-pumping fraud.
 */
export const PLUS_ONE_ELSEWHERE: readonly string[] = [
  '242', '246', '264', '268', '284', '345', '441', '473', '649', '658', '664', '721', '758',
  '767', '784', '809', '829', '849', '868', '869', '876',
]

/** Premium-rate "+1" numbers are never texted (Auth: PLUS_ONE_PREMIUM). */
const PLUS_ONE_PREMIUM = '900'

/**
 * Characters Rust's `str::trim` removes (Unicode White_Space), so input is
 * trimmed exactly as Auth trims it. JavaScript's `trim` differs (it removes
 * U+FEFF and keeps U+0085).
 */
const WHITE_SPACE = new Set<number>([
  0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0x85, 0xa0, 0x1680,
  0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a,
  0x2028, 0x2029, 0x202f, 0x205f, 0x3000,
])

/** Separators people type inside a number: space, dash, brackets, dot, no-break space. */
const SEPARATORS = new Set<number>([0x20, 0x2d, 0x28, 0x29, 0x2e, 0xa0])

const MESSAGES: Record<Exclude<PhoneCheckReason, 'country'>, string> = {
  empty: 'Enter your phone number.',
  characters: 'Use only digits in the number. Spaces, dashes, dots and brackets are fine.',
  length:
    'Enter your full phone number with its area code. Outside the United States, start with + and your country code.',
  country_code: 'Check the country code after the +.',
  area_code: "That area code doesn't exist.",
  exchange: 'Check the number: the 3 digits after the area code are not in use.',
  fictional: 'Check the number: 555-01xx numbers are not real.',
  premium: '900 numbers are premium-rate and cannot get texts.',
}

function trimWhiteSpace(chars: string[]): string[] {
  let start = 0
  let end = chars.length
  while (start < end && WHITE_SPACE.has(chars[start].codePointAt(0)!)) start += 1
  while (end > start && WHITE_SPACE.has(chars[end - 1].codePointAt(0)!)) end -= 1
  return chars.slice(start, end)
}

function isAsciiDigit(c: string): boolean {
  return c.length === 1 && c >= '0' && c <= '9'
}

function refuse(reason: PhoneCheckReason, message: string = MESSAGES[reason as keyof typeof MESSAGES]): PhoneCheckResult {
  return { valid: false, e164: null, reason, message }
}

/** Names joined for a sentence: "Canada", "the United States or Canada", "A, B or C". */
function countryList(countries: PhoneCountry[]): string {
  const names = countries.map((c) => (c.code === 'US' ? 'the United States' : c.name))
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`
}

function countryMessage(countries: PhoneCountry[]): string {
  // A "+1" number cannot be told apart between the United States and
  // Canada, so either one stands for both.
  if (countries.every((c) => c.dialCode === '+1')) return 'Enter a number from the United States or Canada.'
  if (countries.length <= 3) return `Enter a number from ${countryList(countries)}.`
  return 'Numbers from that country are not accepted here.'
}

/** The "+1" shape rules, on the 10 digits after the 1. */
function plusOneReason(national: string): PhoneCheckReason | null {
  const area = national.slice(0, 3)
  const exchange = national.slice(3, 6)
  const line = national.slice(6)
  // Area codes start with 2-9; N11 are service codes (211-911); N9X, 37X and
  // 96X are reserved and not in use.
  if (area[0] < '2') return 'area_code'
  if (area.slice(1) === '11') return 'area_code'
  if (area[1] === '9') return 'area_code'
  if (area.startsWith('37') || area.startsWith('96')) return 'area_code'
  // Exchanges start with 2-9 and are never N11.
  if (exchange[0] < '2') return 'exchange'
  if (exchange.slice(1) === '11') return 'exchange'
  // 555-0100 to 555-0199 are set aside for fiction in every area code.
  if (exchange === '555' && line >= '0100' && line <= '0199') return 'fictional'
  return null
}

/**
 * Check a phone number as typed (or already in E.164) the way ScaleMule Auth
 * checks it before texting. A number without + is read as United States or
 * Canada: 10 digits, or 11 starting with 1.
 *
 * `options.countries` (ISO codes, e.g. `['US', 'CA']`) refuses numbers from
 * any other country. "+1" numbers count as US and CA alike, except the
 * Caribbean "+1" area codes in `PLUS_ONE_ELSEWHERE`. Without it, any country
 * passes. A 900 number never passes.
 *
 * `e164` is set only when `valid` is true. `message` is plain English for
 * the person typing; show your own text per `reason` if you prefer.
 */
export function checkPhoneNumber(input: string, options: PhoneCheckOptions = {}): PhoneCheckResult {
  if (typeof input !== 'string') return refuse('empty')
  const typed = trimWhiteSpace(Array.from(input))
  if (typed.length === 0) return refuse('empty')
  if (typed.length > PHONE_MAX_CHARS) return refuse('length')

  let digits = ''
  for (let index = 0; index < typed.length; index += 1) {
    const c = typed[index]
    if (isAsciiDigit(c)) digits += c
    else if (c === '+' && index === 0) continue
    else if (SEPARATORS.has(c.codePointAt(0)!)) continue
    else return refuse('characters')
  }

  if (typed[0] !== '+') {
    if (digits.length === 10) digits = `1${digits}`
    else if (!(digits.length === 11 && digits.startsWith('1'))) return refuse('length')
  }

  if (digits.length < 10 || digits.length > 15) return refuse('length')
  if (digits.startsWith('0')) return refuse('country_code')

  if (digits.startsWith('1')) {
    if (digits.length !== 11) return refuse('length')
    const reason = plusOneReason(digits.slice(1))
    if (reason) return refuse(reason)
    if (digits.startsWith(PLUS_ONE_PREMIUM, 1)) return refuse('premium')
  }

  const e164 = `+${digits}`
  if (options.countries) {
    const allowed = phoneCountriesFor(options.countries)
    const elsewhere = digits.startsWith('1') && PLUS_ONE_ELSEWHERE.some((area) => digits.startsWith(area, 1))
    const inAllowed = allowed.some(
      (country) => digits.startsWith(country.dialCode.slice(1)) && !(country.dialCode === '+1' && elsewhere)
    )
    if (!inAllowed) return refuse('country', allowed.length ? countryMessage(allowed) : 'Numbers from that country are not accepted here.')
  }

  return { valid: true, e164, reason: null, message: null }
}
