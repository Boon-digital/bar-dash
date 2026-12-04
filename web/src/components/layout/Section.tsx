import type { ReactNode } from 'react'

interface Props {
  title: string
  // The button on the right
  action?: ReactNode
  // The names of the columns, when there is a table in the section
  columns?: ReactNode
  children: ReactNode
}

// One subject on a page: a title with a line below it, without a box around it
export function Section({ title, action, columns, children }: Props) {
  return (
    // @container: what is inside can look at the width of the section and not of the screen, because the menu also takes room
    <section className="@container text-sm">
      <div className="border-b">
        <div className="flex min-h-11 items-center gap-3 py-1.5">
          <h2 className="min-w-0 flex-1 text-base font-medium">{title}</h2>
          {action}
        </div>
        {columns}
      </div>
      {children}
    </section>
  )
}
