import type { ReactNode } from "react"

import { Button } from "@workspace/ui/components/button"
import { Progress } from "@workspace/ui/components/progress"

type SectionHeadingProps = {
  eyebrow: string
  title: string
  action?: ReactNode
}

export function SectionHeading({ eyebrow, title, action }: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div>
        <div className="section-kicker">{eyebrow}</div>
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  )
}

export function TextActionButton({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <Button className="text-button" variant="ghost" size="sm" onClick={onClick}>
      {children}
    </Button>
  )
}

export function IconButton({
  label,
  children,
  onClick,
  className,
}: {
  label: string
  children: ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <Button
      aria-label={label}
      className={className}
      variant="ghost"
      size="icon"
      onClick={onClick}
    >
      {children}
    </Button>
  )
}

export function CourseProgress({ value }: { value: number }) {
  return (
    <Progress
      aria-label="Course progress"
      value={value}
      className="progress-track"
      indicatorClassName="progress-indicator"
    />
  )
}
