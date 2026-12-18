import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { todayIn } from '@bardash/shared'
import { PageHeader } from '@/components/layout/PageHeader'
import { companyQuery } from '@/features/company/api'
import { HoursSections } from '@/features/hours/HoursSections'
import { availabilityQuery } from './api'
import { PeopleFilter } from './PeopleFilter'

export function AvailabilityPage() {
  const { t } = useTranslation()
  const people = useQuery(availabilityQuery)
  // Today at the bar, not on this computer
  const company = useQuery(companyQuery)
  const [picked, setPicked] = useState<string[]>([])
  const pickedPeople = people.data?.filter((person) => picked.includes(person.id))
  // Nobody picked = everyone. Also when the only one picked has left
  const visiblePeople = pickedPeople?.length ? pickedPeople : people.data

  return (
    <>
      <PageHeader title={t('menu.availability')} />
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
