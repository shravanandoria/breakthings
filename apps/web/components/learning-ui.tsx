import type { ReactNode } from "react"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Label } from "@workspace/ui/components/label"
import { Progress } from "@workspace/ui/components/progress"
import { RadioGroupItem } from "@workspace/ui/components/radio-group"
import { cn } from "@workspace/ui/lib/utils"

type SectionHeadingProps = {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}

export function PageHeading({ title, description }: Pick<SectionHeadingProps, "title" | "description">) {
  return (
    <header className="page-heading">
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  )
}

export function SectionHeading({ eyebrow, title, description, action }: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="section-kicker">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p className="section-description">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function TextActionButton({
  children,
  onClick,
  className,
  pressed,
}: {
  children: ReactNode
  onClick: () => void
  className?: string
  pressed?: boolean
}) {
  return (
    <Button className={cn("text-button", className)} variant="ghost" aria-pressed={pressed} onClick={onClick}>
      {children}
    </Button>
  )
}

export function InfoCard({
  title,
  icon,
  tone = "lime",
  children,
}: {
  title: string
  icon: ReactNode
  tone?: "lime" | "blue"
  children: ReactNode
}) {
  return (
    <Card className="panel info-card">
      <h2 className="info-card-title">
        <span className={`info-card-icon tone-${tone}`} aria-hidden="true">{icon}</span>
        {title}
      </h2>
      {children}
    </Card>
  )
}

export function AnswerOption({ id, value, selected, disabled, children }: {
  id: string
  value: string
  selected: boolean
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <Label htmlFor={id} className="answer-option" data-selected={selected || undefined}>
      <span>{children}</span>
      <RadioGroupItem id={id} value={value} disabled={disabled} />
    </Label>
  )
}

export function CourseProgress({ value }: { value: number }) {
  return (
    <Progress
      aria-label="Course progress"
      value={value}
      render={<span />}
      className="course-progress h-1 w-24 shrink-0"
    />
  )
}
