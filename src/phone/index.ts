export type {
  PhoneCountry,
  PhoneNormalizationResult,
  DetectedPhone,
  PhoneCheckReason,
  PhoneCheckResult,
  PhoneCheckOptions,
} from './types'
export { PHONE_COUNTRIES, phoneCountriesFor } from './countries'
export { checkPhoneNumber, PLUS_ONE_ELSEWHERE } from './check'
export { normalizePhoneNumber, normalizeAndValidatePhone } from './normalize'
export { composePhoneNumber } from './compose'
export { isValidE164Phone, E164_REGEX } from './validate'
export { findPhoneCountryByCode, findPhoneCountryByDialCode, detectCountryFromE164 } from './detect'
export { countryFlag } from './flags'
