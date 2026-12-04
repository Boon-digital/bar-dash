import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { todayIn } from '@bardash/shared'
import { PageHeader } from '@/components/layout/PageHeader'
import { companyQuery } from '@/features/company/api'
import { HoursSections } from '@/features/hours/HoursSections'
import { availabilityQuery } from './api'
import { PeopleFilter } from './PeopleFilter'

// When everyone can work. The same parts as the opening hours on the Company page, with one row per person
export function AvailabilityPage() {
  const { t } = useTranslation()
  const people = useQuery(availabilityQuery)
  // For the timezone: at night it can already be tomorrow on the computer of someone in another country
  const company = useQuery(companyQuery)
  const [picked, setPicked] = useState<string[]>([])
  const pickedPeople = people.data?.filter((person) => picked.includes(person.id))
  // Nobody picked = everyone. Also when the only person you picked does not work here any more
  const visiblePeople = pickedPeople?.length ? pickedPeople : people.data

  return (
    <>
      <PageHeader title={t('menu.availability')} />
      {/* Already there while it is loading, so the rest does not jump down */}
      <PeopleFilter people={people.data} picked={picked} onChange={setPicked} />
      <div className="mt-4">
        <HoursSections
          kind="availability"
          owners={visiblePeople}
          today={company.data && todayIn(company.data.timezone)}
          queries={[people, company]}
        />
      </div>
    </>
  )
}
