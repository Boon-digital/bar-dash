import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

function Tabs({ className, orientation = 'horizontal', ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn('group/tabs flex gap-2 data-horizontal:flex-col', className)}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-horizontal/tabs:h-8 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'bg-muted',
        line: 'gap-1 bg-transparent',
        // Tabs at the bottom of a header with a border-b (see PanelContent's `tabs`): plain text, the open tab dark
        // with a line under it. -mb-px: the tabs lie over that border, so the line under the open tab covers it.
        // h-11 (44px): a roomy bar, so the tabs are easy to click
        header: '-mb-px gap-5 rounded-none bg-transparent p-0 group-data-horizontal/tabs:h-11',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function TabsList({
  className,
  variant = 'default',
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent',
        'data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground',
        // header: only as wide as the text (flex-none), square, no background. The line is the bottom border (2px):
        // see-through until the tab is open, then the primary colour (the text stays dark). h-full: down to the
        // header's border, so the line lies on it. The closed tabs a lighter weight (normal), the open one medium
        // The dark: copies are needed because the dark:data-active: rules above would win otherwise (a tinted
        // background and a grey line around the open tab)
        'group-data-[variant=header]/tabs-list:h-full group-data-[variant=header]/tabs-list:flex-none group-data-[variant=header]/tabs-list:rounded-none group-data-[variant=header]/tabs-list:border-x-0 group-data-[variant=header]/tabs-list:border-t-0 group-data-[variant=header]/tabs-list:border-b-2 group-data-[variant=header]/tabs-list:px-0.5 group-data-[variant=header]/tabs-list:text-muted-foreground group-data-[variant=header]/tabs-list:hover:text-foreground group-data-[variant=header]/tabs-list:data-active:border-b-primary group-data-[variant=header]/tabs-list:data-active:bg-transparent group-data-[variant=header]/tabs-list:data-active:text-foreground group-data-[variant=header]/tabs-list:font-normal group-data-[variant=header]/tabs-list:data-active:font-medium',
        'dark:group-data-[variant=header]/tabs-list:data-active:border-b-primary dark:group-data-[variant=header]/tabs-list:data-active:bg-transparent',
        'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100',
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel data-slot="tabs-content" className={cn('flex-1 text-sm outline-none', className)} {...props} />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
