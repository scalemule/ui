# @scalemule/ui

Shared phone utilities and optional React input components for ScaleMule SDKs.

## Install

```bash
npm install @scalemule/ui
```

## Exports

`@scalemule/ui` and `@scalemule/ui/phone` export:

- `PHONE_COUNTRIES`, `phoneCountriesFor`
- `checkPhoneNumber`, `PLUS_ONE_ELSEWHERE`
- `normalizePhoneNumber`, `normalizeAndValidatePhone`
- `composePhoneNumber`
- `isValidE164Phone`, `E164_REGEX`
- `findPhoneCountryByCode`, `findPhoneCountryByDialCode`, `detectCountryFromE164`
- `countryFlag`

`@scalemule/ui/react` exports:

- `PhoneInput`
- `CountrySelect`, `COUNTRIES`

## Usage

```ts
import { normalizeAndValidatePhone } from '@scalemule/ui/phone'

const result = normalizeAndValidatePhone('(415) 555-0123', 'US')
```

```tsx
import { PhoneInput } from '@scalemule/ui/react'

export function PhoneField() {
  return <PhoneInput value="" onChange={() => {}} />
}
```

### Check a number before you text it

`checkPhoneNumber` runs the checks ScaleMule Auth runs before it sends a
code, so a number Auth would refuse never leaves the page, and the server
route can run the same check.

```ts
import { checkPhoneNumber } from '@scalemule/ui/phone'

checkPhoneNumber('(415) 555-0234')
// { valid: true, e164: '+14155550234', reason: null, message: null }

checkPhoneNumber('(415) 555-0150', { countries: ['US', 'CA'] })
// { valid: false, e164: null, reason: 'fictional',
//   message: 'Check the number: 555-01xx numbers are not real.' }
```

It reads a number without + as United States or Canada, and refuses:

- anything but digits, a leading +, spaces, dashes, dots and brackets
  (`characters`), too few or too many digits (`length`), a country code
  starting with 0 (`country_code`);
- "+1" area codes not in use: starting with 0 or 1, N11 (211 to 911), N9X,
  37X and 96X (`area_code`);
- "+1" exchanges (the 3 digits after the area code) starting with 0 or 1 or
  N11 (`exchange`);
- 555-0100 to 555-0199, which are fictional (`fictional`);
- 900 numbers (`premium`);
- with `countries`, any other country (`country`). US and CA both mean
  "+1" without the Caribbean area codes in `PLUS_ONE_ELSEWHERE`.

`message` is plain English for the person typing. It does not prove that the
number exists or is a mobile: only a text does.

### Limit the picker to some countries

```tsx
<label htmlFor="mobile">Your mobile number</label>
<PhoneInput
  value={phone}
  onChange={setPhone}
  countries={['US', 'CA']}
  defaultCountry="US"
  inputProps={{ id: 'mobile', name: 'phone', autoComplete: 'tel-national' }}
/>
```

`countries` lists the countries offered, in order; a pasted number from any
other country is not detected. `inputProps` goes on the number field itself:
give it an `id` for your `<label htmlFor>`, a `name` for your form, and
`aria-invalid` / `aria-describedby` for your error message.

## License

MIT
