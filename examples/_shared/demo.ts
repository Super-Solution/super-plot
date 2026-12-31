export const rows = [
  { month: 'Jul', revenue: 120, cost: 80 }, { month: 'Aug', revenue: 138, cost: 84 }, { month: 'Sep', revenue: 151, cost: 91 },
  { month: 'Oct', revenue: 149, cost: 97 }, { month: 'Nov', revenue: 171, cost: 99 }
]
export const TYPES = ['bar', 'line', 'area'] as const
export type ChartType = (typeof TYPES)[number]
export const specOf = (type: ChartType) => ({ type, title: 'Revenue vs cost', subtitle: 'USD thousands', x: 'month', y: ['revenue', 'cost'], data: rows })
