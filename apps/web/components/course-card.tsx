import { ArrowUpRight, Code2, Plus } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { CourseProgress } from "@/components/learning-ui"
import type { Course } from "@/lib/learning-types"

type CourseCardProps = {
  course: Pick<Course, "title" | "description" | "level" | "accent"> & Partial<Pick<Course, "duration" | "progress">>
  selected?: boolean
  onSelect: () => void
  onSave?: () => void
  saveLabel?: string
}

export function CourseCard({ course, selected, onSelect, onSave, saveLabel }: CourseCardProps) {
  return (
    <Card className="course-card" data-selected={selected || undefined}>
      <Button className="course-card-main" variant="ghost" aria-pressed={selected} onClick={onSelect}>
        <span className={`course-art tone-${course.accent}`} aria-hidden="true">
          <Code2 size={21} />
          <span className="art-lines" />
        </span>
        <span className="course-card-content">
          <span className="course-topline">
            <Badge variant="outline" className={`course-level-badge tone-${course.accent}`}>
              <span className="level-dot" />{course.level}
            </Badge>
            {course.duration && <Badge variant="secondary" className="course-duration-badge">{course.duration}</Badge>}
          </span>
          <strong>{course.title}</strong>
          {course.description && <span className="course-description">{course.description}</span>}
          {course.progress !== undefined && <span className="course-progress-row">
            <CourseProgress value={course.progress} />
            <span>{course.progress}%</span>
          </span>}
        </span>
      </Button>
      {onSave && <Button className="course-menu" variant="ghost" size="icon-lg" aria-label={saveLabel ?? `Add ${course.title}`} onClick={onSave}>
        <Plus className="size-5" />
      </Button>}
    </Card>
  )
}

export function StartCourseCard({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="outline" className="add-course-card" onClick={onClick}>
      <span className="course-art tone-lime"><Plus className="size-5" /></span>
      <span className="course-card-content"><strong>Start something new</strong><span className="course-description">Build a path for another skill</span></span>
      <ArrowUpRight className="add-arrow" />
    </Button>
  )
}
