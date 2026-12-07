import type { InputHTMLAttributes } from 'react'

export interface PhoneInputClassNames {
  root?: string
  trigger?: string
  dropdown?: string
  search?: string
  list?: string
  option?: string
  optionActive?: string
  optionSelected?: string
  numberInput?: string
}

/**
 * Attributes for the number field itself (id, name, autoComplete,
 * aria-invalid, aria-describedby, onBlur, ...). Give it an `id` and name it
 * with your own `<label htmlFor>`; without an id, aria-label or
 * aria-labelledby it is named "Phone number".
 */
export type PhoneInputNumberProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'disabled' | 'autoFocus' | 'placeholder' | 'className'
>

export interface PhoneInputProps {
  value: string
  onChange: (value: string) => void
  defaultCountry?: string
  /**
   * ISO codes of the countries to offer (e.g. ["US", "CA"]), in that order.
   * Pasted numbers from other countries are not detected. Leave out for all.
   */
  countries?: readonly string[]
  classNames?: PhoneInputClassNames
  disabled?: boolean
  autoFocus?: boolean
  id?: string
  placeholder?: string
  inputProps?: PhoneInputNumberProps
}
