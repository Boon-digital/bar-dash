import type { ReactNode } from 'react'

interface Props {
  title: string
  action?: ReactNode
  children: ReactNode
}

export function Section({ title, action, children }: Props) {
  return (
    // @container: the content sizes to the section, not the screen
    <section className="@container text-sm">
      <div className="flex min-h-11 items-center gap-3 py-1.5">
        <h2 className="min-w-0 flex-1 text-base font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
