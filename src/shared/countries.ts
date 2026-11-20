/**
 * The 195 sovereign countries of the world: the 193 member states of the United Nations plus the Holy See and the State of Palestine (UN observer states).
 * `code` is ISO 3166-1 alpha-2, `continent` is one of AF Africa, AS Asia, EU Europe, NA North America, SA South America, OC Oceania.
 * Dependent territories and regions (Hong Kong, Tibet, Puerto Rico…) are not countries here.
 */
export type Continent = 'AF' | 'AS' | 'EU' | 'NA' | 'SA' | 'OC'
export interface Country { code: string; name: string; continent: Continent }

export const CONTINENTS: Record<Continent, string> = { AF: 'Africa', AS: 'Asia', EU: 'Europe', NA: 'North America', SA: 'South America', OC: 'Oceania' }

const RAW: ReadonlyArray<readonly [string, string, Continent]> = [
  ['AF', 'Afghanistan', 'AS'], ['AL', 'Albania', 'EU'], ['DZ', 'Algeria', 'AF'], ['AD', 'Andorra', 'EU'], ['AO', 'Angola', 'AF'], ['AG', 'Antigua and Barbuda', 'NA'], ['AR', 'Argentina', 'SA'], ['AM', 'Armenia', 'AS'], ['AU', 'Australia', 'OC'], ['AT', 'Austria', 'EU'],
  ['AZ', 'Azerbaijan', 'AS'], ['BS', 'Bahamas', 'NA'], ['BH', 'Bahrain', 'AS'], ['BD', 'Bangladesh', 'AS'], ['BB', 'Barbados', 'NA'], ['BY', 'Belarus', 'EU'], ['BE', 'Belgium', 'EU'], ['BZ', 'Belize', 'NA'], ['BJ', 'Benin', 'AF'], ['BT', 'Bhutan', 'AS'],
  ['BO', 'Bolivia', 'SA'], ['BA', 'Bosnia and Herzegovina', 'EU'], ['BW', 'Botswana', 'AF'], ['BR', 'Brazil', 'SA'], ['BN', 'Brunei', 'AS'], ['BG', 'Bulgaria', 'EU'], ['BF', 'Burkina Faso', 'AF'], ['BI', 'Burundi', 'AF'], ['CV', 'Cabo Verde', 'AF'], ['KH', 'Cambodia', 'AS'],
  ['CM', 'Cameroon', 'AF'], ['CA', 'Canada', 'NA'], ['CF', 'Central African Republic', 'AF'], ['TD', 'Chad', 'AF'], ['CL', 'Chile', 'SA'], ['CN', 'China', 'AS'], ['CO', 'Colombia', 'SA'], ['KM', 'Comoros', 'AF'], ['CG', 'Congo', 'AF'], ['CD', 'Democratic Republic of the Congo', 'AF'],
  ['CR', 'Costa Rica', 'NA'], ['CI', "Côte d'Ivoire", 'AF'], ['HR', 'Croatia', 'EU'], ['CU', 'Cuba', 'NA'], ['CY', 'Cyprus', 'EU'], ['CZ', 'Czechia', 'EU'], ['DK', 'Denmark', 'EU'], ['DJ', 'Djibouti', 'AF'], ['DM', 'Dominica', 'NA'], ['DO', 'Dominican Republic', 'NA'],
  ['EC', 'Ecuador', 'SA'], ['EG', 'Egypt', 'AF'], ['SV', 'El Salvador', 'NA'], ['GQ', 'Equatorial Guinea', 'AF'], ['ER', 'Eritrea', 'AF'], ['EE', 'Estonia', 'EU'], ['SZ', 'Eswatini', 'AF'], ['ET', 'Ethiopia', 'AF'], ['FJ', 'Fiji', 'OC'], ['FI', 'Finland', 'EU'],
  ['FR', 'France', 'EU'], ['GA', 'Gabon', 'AF'], ['GM', 'Gambia', 'AF'], ['GE', 'Georgia', 'AS'], ['DE', 'Germany', 'EU'], ['GH', 'Ghana', 'AF'], ['GR', 'Greece', 'EU'], ['GD', 'Grenada', 'NA'], ['GT', 'Guatemala', 'NA'], ['GN', 'Guinea', 'AF'],
  ['GW', 'Guinea-Bissau', 'AF'], ['GY', 'Guyana', 'SA'], ['HT', 'Haiti', 'NA'], ['VA', 'Holy See', 'EU'], ['HN', 'Honduras', 'NA'], ['HU', 'Hungary', 'EU'], ['IS', 'Iceland', 'EU'], ['IN', 'India', 'AS'], ['ID', 'Indonesia', 'AS'], ['IR', 'Iran', 'AS'],
  ['IQ', 'Iraq', 'AS'], ['IE', 'Ireland', 'EU'], ['IL', 'Israel', 'AS'], ['IT', 'Italy', 'EU'], ['JM', 'Jamaica', 'NA'], ['JP', 'Japan', 'AS'], ['JO', 'Jordan', 'AS'], ['KZ', 'Kazakhstan', 'AS'], ['KE', 'Kenya', 'AF'], ['KI', 'Kiribati', 'OC'],
  ['KP', 'North Korea', 'AS'], ['KR', 'South Korea', 'AS'], ['KW', 'Kuwait', 'AS'], ['KG', 'Kyrgyzstan', 'AS'], ['LA', 'Laos', 'AS'], ['LV', 'Latvia', 'EU'], ['LB', 'Lebanon', 'AS'], ['LS', 'Lesotho', 'AF'], ['LR', 'Liberia', 'AF'], ['LY', 'Libya', 'AF'],
  ['LI', 'Liechtenstein', 'EU'], ['LT', 'Lithuania', 'EU'], ['LU', 'Luxembourg', 'EU'], ['MG', 'Madagascar', 'AF'], ['MW', 'Malawi', 'AF'], ['MY', 'Malaysia', 'AS'], ['MV', 'Maldives', 'AS'], ['ML', 'Mali', 'AF'], ['MT', 'Malta', 'EU'], ['MH', 'Marshall Islands', 'OC'],
  ['MR', 'Mauritania', 'AF'], ['MU', 'Mauritius', 'AF'], ['MX', 'Mexico', 'NA'], ['FM', 'Micronesia', 'OC'], ['MD', 'Moldova', 'EU'], ['MC', 'Monaco', 'EU'], ['MN', 'Mongolia', 'AS'], ['ME', 'Montenegro', 'EU'], ['MA', 'Morocco', 'AF'], ['MZ', 'Mozambique', 'AF'],
  ['MM', 'Myanmar', 'AS'], ['NA', 'Namibia', 'AF'], ['NR', 'Nauru', 'OC'], ['NP', 'Nepal', 'AS'], ['NL', 'Netherlands', 'EU'], ['NZ', 'New Zealand', 'OC'], ['NI', 'Nicaragua', 'NA'], ['NE', 'Niger', 'AF'], ['NG', 'Nigeria', 'AF'], ['MK', 'North Macedonia', 'EU'],
  ['NO', 'Norway', 'EU'], ['OM', 'Oman', 'AS'], ['PK', 'Pakistan', 'AS'], ['PW', 'Palau', 'OC'], ['PS', 'Palestine', 'AS'], ['PA', 'Panama', 'NA'], ['PG', 'Papua New Guinea', 'OC'], ['PY', 'Paraguay', 'SA'], ['PE', 'Peru', 'SA'], ['PH', 'Philippines', 'AS'],
  ['PL', 'Poland', 'EU'], ['PT', 'Portugal', 'EU'], ['QA', 'Qatar', 'AS'], ['RO', 'Romania', 'EU'], ['RU', 'Russia', 'EU'], ['RW', 'Rwanda', 'AF'], ['KN', 'Saint Kitts and Nevis', 'NA'], ['LC', 'Saint Lucia', 'NA'], ['VC', 'Saint Vincent and the Grenadines', 'NA'], ['WS', 'Samoa', 'OC'],
  ['SM', 'San Marino', 'EU'], ['ST', 'São Tomé and Príncipe', 'AF'], ['SA', 'Saudi Arabia', 'AS'], ['SN', 'Senegal', 'AF'], ['RS', 'Serbia', 'EU'], ['SC', 'Seychelles', 'AF'], ['SL', 'Sierra Leone', 'AF'], ['SG', 'Singapore', 'AS'], ['SK', 'Slovakia', 'EU'], ['SI', 'Slovenia', 'EU'],
  ['SB', 'Solomon Islands', 'OC'], ['SO', 'Somalia', 'AF'], ['ZA', 'South Africa', 'AF'], ['SS', 'South Sudan', 'AF'], ['ES', 'Spain', 'EU'], ['LK', 'Sri Lanka', 'AS'], ['SD', 'Sudan', 'AF'], ['SR', 'Suriname', 'SA'], ['SE', 'Sweden', 'EU'], ['CH', 'Switzerland', 'EU'],
  ['SY', 'Syria', 'AS'], ['TJ', 'Tajikistan', 'AS'], ['TZ', 'Tanzania', 'AF'], ['TH', 'Thailand', 'AS'], ['TL', 'Timor-Leste', 'AS'], ['TG', 'Togo', 'AF'], ['TO', 'Tonga', 'OC'], ['TT', 'Trinidad and Tobago', 'NA'], ['TN', 'Tunisia', 'AF'], ['TR', 'Türkiye', 'AS'],
  ['TM', 'Turkmenistan', 'AS'], ['TV', 'Tuvalu', 'OC'], ['UG', 'Uganda', 'AF'], ['UA', 'Ukraine', 'EU'], ['AE', 'United Arab Emirates', 'AS'], ['GB', 'United Kingdom', 'EU'], ['US', 'United States', 'NA'], ['UY', 'Uruguay', 'SA'], ['UZ', 'Uzbekistan', 'AS'], ['VU', 'Vanuatu', 'OC'],
  ['VE', 'Venezuela', 'SA'], ['VN', 'Vietnam', 'AS'], ['YE', 'Yemen', 'AS'], ['ZM', 'Zambia', 'AF'], ['ZW', 'Zimbabwe', 'AF']
]

export const COUNTRIES: readonly Country[] = RAW.map(([code, name, continent]) => ({ code, name, continent }))

/** The whole world, chosen when no country is: the first entry of the Countries dropdown. */
export const WORLD = { code: 'WORLD', name: 'World', flag: '🌐' } as const

export const countryByCode = (code: string | null | undefined): Country | undefined => (code ? COUNTRIES.find((c) => c.code === code) : undefined)

/** The flag of a country as an emoji, from its two letters. */
export const flagOf = (code: string): string => String.fromCodePoint(...[...code.toUpperCase()].map((ch) => 0x1f1a5 + ch.charCodeAt(0)))
