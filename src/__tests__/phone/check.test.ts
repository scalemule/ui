import { describe, test, expect } from 'vitest'
import { checkPhoneNumber, PLUS_ONE_ELSEWHERE } from '../../phone'

const NBSP = String.fromCharCode(0xa0)
const TAB = String.fromCharCode(0x09)
const LF = String.fromCharCode(0x0a)
const LINE_SEPARATOR = String.fromCharCode(0x2028)
const BOM = String.fromCharCode(0xfeff)
const NEL = String.fromCharCode(0x85)

const reason = (input: string, countries?: string[]) =>
  checkPhoneNumber(input, countries ? { countries } : undefined).reason

describe('checkPhoneNumber: numbers as people type and paste them', () => {
  test.each([
    ['(415) 555-0234', '+14155550234'],
    [' 415.555.0234 ', '+14155550234'],
    ['1 415 555 0234', '+14155550234'],
    ['+1 (415) 555-0234', '+14155550234'],
    ['4155550234', '+14155550234'],
    ['+14155550234', '+14155550234'],
    ['14155550234', '+14155550234'],
    ['415-555-0234', '+14155550234'],
    [`415${NBSP}555${NBSP}0234`, '+14155550234'],
    [`${TAB}+1 415 555 0234${LF}`, '+14155550234'],
    [`+1 415 555 0234${LINE_SEPARATOR}`, '+14155550234'],
    [`${NEL}4155550234`, '+14155550234'],
    ['+1 604 555 0234', '+16045550234'],
    ['+44 20 7946 0958', '+442079460958'],
    ['+353 1 234 5678', '+35312345678'],
    [`+359${NBSP}88 123 4567`, '+359881234567'],
  ])('%j is %s', (typed, e164) => {
    expect(checkPhoneNumber(typed)).toEqual({ valid: true, e164, reason: null, message: null })
  })

  test('nothing typed', () => {
    expect(reason('')).toBe('empty')
    expect(reason('   ')).toBe('empty')
    expect(reason(`${NBSP}${TAB}`)).toBe('empty')
    expect(checkPhoneNumber(undefined as unknown as string).reason).toBe('empty')
  })

  test.each([
    'call me 4155550234',
    'reader@example.com',
    // Arabic-Indic digits: Auth refuses them too.
    '+' + String.fromCharCode(0x664, 0x664, 0x662, 0x660, 0x667, 0x669, 0x664, 0x666, 0x660, 0x669, 0x665, 0x668),
    '415+5550234',
    '415/555/0234',
    'Пламен 4155550234',
    '山田4155550234',
    `${String.fromCodePoint(0x1f4de)}4155550234`,
    // Fullwidth digits are not ASCII digits.
    String.fromCharCode(0xff14, 0xff11, 0xff15) + '5550234',
    // Rust's trim keeps a byte order mark, so Auth refuses it.
    `${BOM}4155550234`,
  ])('%j has characters that are not part of a number', (typed) => {
    expect(reason(typed)).toBe('characters')
  })

  test.each([
    '555-0234',
    '415 555 02345',
    '0415 555 0234',
    '+1 415 555 023',
    '+1 415 555 02345',
    '+44 7911',
    '+1234567',
    '+11111111',
    '+441234567',
    '+1234567890123456',
    '+4412345678901234',
    '+1 415 555 0234 +1 415 555 0234 +1 415 555 0234',
  ])('%j has the wrong number of digits', (typed) => {
    expect(reason(typed)).toBe('length')
  })

  test('a country code never starts with 0', () => {
    expect(reason('+0 415 555 0234')).toBe('country_code')
  })

  test('the message is plain English and e164 is only given when valid', () => {
    const refused = checkPhoneNumber('+1 415 555 0150')
    expect(refused).toEqual({
      valid: false,
      e164: null,
      reason: 'fictional',
      message: 'Check the number: 555-01xx numbers are not real.',
    })
    expect(checkPhoneNumber('+1 211 555 0234').message).toBe("That area code doesn't exist.")
  })
})

describe('checkPhoneNumber: "+1" numbers Auth will not text', () => {
  test.each([
    ['+1 015 555 0234', 'starts with 0'],
    ['+1 115 555 0234', 'starts with 1'],
    ['115 555 0234', 'starts with 1, no +'],
    ['+1 211 555 0234', 'N11'],
    ['+1 911 555 0234', 'N11'],
    ['+1 290 555 0234', 'N9X'],
    ['+1 499 555 0234', 'N9X'],
    ['+1 370 555 0234', '37X'],
    ['+1 379 555 0234', '37X'],
    ['+1 960 555 0234', '96X'],
    ['+1 969 555 0234', '96X'],
  ])('%s: area code (%s)', (typed) => {
    expect(reason(typed)).toBe('area_code')
  })

  test.each([
    ['+1 415 055 0234', 'starts with 0'],
    ['+1 415 155 0234', 'starts with 1'],
    ['+1 415 211 0234', 'N11'],
    ['+1 415 411 0234', 'N11'],
    ['+1 415 911 0234', 'N11'],
  ])('%s: exchange (%s)', (typed) => {
    expect(reason(typed)).toBe('exchange')
  })

  test.each(['+1 415 555 0100', '+1 415 555 0150', '(925) 555-0199', '925.555.0101'])(
    '%s is a fictional 555-01xx number',
    (typed) => {
      expect(reason(typed)).toBe('fictional')
    }
  )

  test.each([
    '+1 415 555 0099',
    '+1 415 555 0200',
    '+1 415 555 1212',
    '+1 380 555 0234',
    '+1 959 555 0234',
    '+1 970 555 0234',
    '+1 415 210 0234',
    '+1 415 212 0234',
    '+1 212 555 0234',
  ])('%s is plausible', (typed) => {
    expect(checkPhoneNumber(typed).valid).toBe(true)
  })

  test('900 numbers are premium-rate and never pass', () => {
    expect(reason('+1 900 555 0234')).toBe('premium')
    expect(reason('900 555 0234', ['US', 'CA'])).toBe('premium')
  })
})

describe('checkPhoneNumber: countries', () => {
  test('without countries every country passes, the Caribbean too', () => {
    expect(checkPhoneNumber('+1 876 555 0234').valid).toBe(true)
    expect(checkPhoneNumber('+44 20 7946 0958').valid).toBe(true)
  })

  test.each(PLUS_ONE_ELSEWHERE.map((area) => [area]))('+1 %s is not the United States or Canada', (area) => {
    expect(checkPhoneNumber(`+1 ${area} 555 0234`, { countries: ['US', 'CA'] })).toEqual({
      valid: false,
      e164: null,
      reason: 'country',
      message: 'Enter a number from the United States or Canada.',
    })
  })

  test('US and CA each accept every other "+1" number, as Auth\'s "1" does', () => {
    expect(checkPhoneNumber('+1 604 555 0234', { countries: ['US'] }).valid).toBe(true)
    expect(checkPhoneNumber('+1 415 555 0234', { countries: ['CA'] }).valid).toBe(true)
    expect(checkPhoneNumber('+1 787 555 0234', { countries: ['US'] }).valid).toBe(true)
  })

  test('other countries are refused with the list of accepted ones', () => {
    expect(reason('+44 20 7946 0958', ['US', 'CA'])).toBe('country')
    expect(checkPhoneNumber('+33 1 23 45 67 89', { countries: ['us', 'gb'] }).message).toBe(
      'Enter a number from the United States or United Kingdom.'
    )
    expect(checkPhoneNumber('+44 20 7946 0958', { countries: ['us', 'gb'] }).valid).toBe(true)
    expect(checkPhoneNumber('+33 1 23 45 67 89', { countries: ['US', 'GB', 'DE', 'IE'] }).message).toBe(
      'Numbers from that country are not accepted here.'
    )
  })

  test('an empty or unknown list accepts nothing, as in Auth', () => {
    expect(reason('+1 415 555 0234', [])).toBe('country')
    expect(reason('+1 415 555 0234', ['XX'])).toBe('country')
  })

  test('the shape is checked before the country', () => {
    expect(reason('+1 211 555 0234', ['GB'])).toBe('area_code')
    expect(reason('+1 415 555 0150', ['GB'])).toBe('fictional')
  })
})
