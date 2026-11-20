/** What a country's dashboard shows from the World Bank open data (the latest year it has for each country). `wb` is the World Bank indicator code. */
export type IndicatorGroup = 'economy' | 'health' | 'society' | 'energy'
export type Unit = 'people' | 'usd' | 'percent' | 'years' | 'per-1000' | 'per-1000-births' | 'tonnes' | 'kg-oil' | 'index'
export interface Indicator { id: string; wb: string; label: string; group: IndicatorGroup; unit: Unit }

export const INDICATORS: readonly Indicator[] = [
  { id: 'population', wb: 'SP.POP.TOTL', label: 'Population', group: 'society', unit: 'people' },
  { id: 'gdp', wb: 'NY.GDP.MKTP.CD', label: 'GDP (current US$)', group: 'economy', unit: 'usd' },
  { id: 'gdpPerCapita', wb: 'NY.GDP.PCAP.CD', label: 'GDP per person (US$)', group: 'economy', unit: 'usd' },
  { id: 'gdpGrowth', wb: 'NY.GDP.MKTP.KD.ZG', label: 'GDP growth', group: 'economy', unit: 'percent' },
  { id: 'inflation', wb: 'FP.CPI.TOTL.ZG', label: 'Inflation (consumer prices)', group: 'economy', unit: 'percent' },
  { id: 'unemployment', wb: 'SL.UEM.TOTL.ZS', label: 'Unemployment', group: 'economy', unit: 'percent' },
  { id: 'exports', wb: 'NE.EXP.GNFS.ZS', label: 'Exports of goods and services (% of GDP)', group: 'economy', unit: 'percent' },
  { id: 'debt', wb: 'GC.DOD.TOTL.GD.ZS', label: 'Central government debt (% of GDP)', group: 'economy', unit: 'percent' },
  { id: 'remittances', wb: 'BX.TRF.PWKR.CD.DT', label: 'Money sent home by workers abroad (US$)', group: 'economy', unit: 'usd' },
  { id: 'gini', wb: 'SI.POV.GINI', label: 'Income inequality (Gini, 0 equal – 100 unequal)', group: 'economy', unit: 'index' },
  { id: 'lifeExpectancy', wb: 'SP.DYN.LE00.IN', label: 'Life expectancy at birth', group: 'health', unit: 'years' },
  { id: 'infantMortality', wb: 'SP.DYN.IMRT.IN', label: 'Infant deaths per 1,000 births', group: 'health', unit: 'per-1000-births' },
  { id: 'healthSpending', wb: 'SH.XPD.CHEX.GD.ZS', label: 'Health spending (% of GDP)', group: 'health', unit: 'percent' },
  { id: 'physicians', wb: 'SH.MED.PHYS.ZS', label: 'Doctors per 1,000 people', group: 'health', unit: 'per-1000' },
  { id: 'internet', wb: 'IT.NET.USER.ZS', label: 'People using the internet', group: 'society', unit: 'percent' },
  { id: 'literacy', wb: 'SE.ADT.LITR.ZS', label: 'Adult literacy', group: 'society', unit: 'percent' },
  { id: 'electricity', wb: 'EG.ELC.ACCS.ZS', label: 'People with electricity', group: 'energy', unit: 'percent' },
  { id: 'energyUse', wb: 'EG.USE.PCAP.KG.OE', label: 'Energy use per person (kg of oil equivalent)', group: 'energy', unit: 'kg-oil' },
  { id: 'co2', wb: 'EN.GHG.CO2.PC.CE.AR5', label: 'CO₂ per person (tonnes)', group: 'energy', unit: 'tonnes' }
]
