import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { cn } from '@/lib/utils'

interface Props<T extends string | number> {
  // What you pick, for a screen reader. The buttons themselves only say the options
  'aria-label': string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}

// A few options next to each other, and one of them is on. You always see all of them, so you also see what the
// other choice is. It looks like the Week and Day buttons of the roster, but you pick a value and not another page.
// E.g. the zoom of the Day view, or Draft or Published
export function Segmented<T extends string | number>({
  'aria-label': label,
  value,
  options,
  onChange,
  className,
}: Props<T>) {
  return (
    <RadioGroup<T>
      aria-label={label}
      value={value}
      onValueChange={onChange}
      className={cn('inline-flex h-8 w-fit items-center rounded-lg bg-muted p-[3px]', className)}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className="inline-flex h-full cursor-pointer items-center rounded-md border border-transparent px-2.5 text-sm font-medium whitespace-nowrap text-foreground/60 tabular-nums transition-all outline-none hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm dark:text-muted-foreground dark:hover:text-foreground dark:data-checked:border-input dark:data-checked:bg-input/30 dark:data-checked:text-foreground"
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}
