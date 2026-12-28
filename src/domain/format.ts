const money = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
const day = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })
const moment = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export const formatCents = (cents: number) => money.format(cents / 100)
export const formatDay = (date: string) => day.format(new Date(`${date}T00:00:00Z`))
export const formatMoment = (iso: string) => moment.format(new Date(iso))

/** The local calendar day, as YYYY-MM-DD. */
export function toDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
