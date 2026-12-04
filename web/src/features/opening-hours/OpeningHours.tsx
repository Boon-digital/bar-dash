import { useQuery } from '@tanstack/react-query'
import { todayIn, type HoursOwner } from '@bardash/shared'
import { companyQuery } from '@/features/company/api'
import { HoursSections } from '@/features/hours/HoursSections'
import { exceptionsQuery, weekQuery } from './api'

// When the bar is open, on the Company page. The same parts as on the Availability page, with one row: the bar
export function OpeningHours() {
  const company = useQuery(companyQuery)
  const week = useQuery(weekQuery)
  const exceptions = useQuery(exceptionsQuery)
  const bar: HoursOwner | undefined =
    company.data && week.data && exceptions.data
      ? { id: 'bar', name: company.data.name, week: week.data, exceptions: exceptions.data }
      : undefined

  return (
    <HoursSections
      kind="openingHours"
      owners={bar && [bar]}
      today={company.data && todayIn(company.data.timezone)}
      queries={[company, week, exceptions]}
    />
  )
}
