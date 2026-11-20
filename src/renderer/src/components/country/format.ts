const compact = (n: number, digits = 2): string => {
  const a = Math.abs(n)
  const [div, tag] = a >= 1e12 ? [1e12, ' trillion'] : a >= 1e9 ? [1e9, ' billion'] : a >= 1e6 ? [1e6, ' million'] : a >= 1e4 ? [1e3, ' thousand'] : [1, '']
  return `${(n / div).toLocaleString('en', { maximumFractionDigits: div === 1 ? 1 : digits })}${tag}`
}

/** A value with its unit, readable: 1.46 billion people, $3.96 trillion, 7.6%, 72.2 years. */
export function formatValue(value: number, unit: string): string {
  switch (unit) {
    case 'people': return `${compact(value)} people`
    case 'usd': return value < 1e6 ? `$${Math.round(value).toLocaleString('en')}` : `$${compact(value)}`
    case 'percent': return `${value.toLocaleString('en', { maximumFractionDigits: 1 })}%`
    case 'years': return `${value.toLocaleString('en', { maximumFractionDigits: 1 })} years`
    case 'per-1000': return value.toLocaleString('en', { maximumFractionDigits: 2 })
    case 'per-1000-births': return value.toLocaleString('en', { maximumFractionDigits: 1 })
    case 'tonnes': return `${value.toLocaleString('en', { maximumFractionDigits: 2 })} t`
    case 'kg-oil': return `${Math.round(value).toLocaleString('en')} kg`
    default: return value.toLocaleString('en', { maximumFractionDigits: 1 })
  }
}

/** A money amount of one currency with enough digits to be useful: 90.42 INR, 0.0067 USD. */
export function formatMoney(value: number | null, code: string | null): string {
  if (value === null) return 'No rate yet'
  const digits = value >= 100 ? 2 : value >= 1 ? 3 : 5
  return `${value.toLocaleString('en', { maximumFractionDigits: digits })}${code ? ` ${code}` : ''}`
}

export const dateOf = (iso: string | null): string => (iso ? new Date(iso).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }) : 'not read yet')
