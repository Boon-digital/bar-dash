export function SectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
