import { Code2, Plus } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { CourseProgress, IconButton } from "@/components/learning-ui"
import type { Course } from "@/lib/learning-types"

type CourseCardProps = {
  course: Pick<Course, "title" | "description" | "level" | "progress" | "accent"> & { duration?: string }
  selected: boolean
  onSelect: () => void
  onSave?: () => void
  saveLabel?: string
}

export function CourseCard({ course, selected, onSelect, onSave, saveLabel }: CourseCardProps) {
  return (
    <Card className={`course-card ${selected ? "course-selected" : ""}`}>
      <Button className="course-card-main" variant="ghost" onClick={onSelect}>
        <span className={`course-art art-${course.accent}`}>
          <Code2 size={21} />
          <span className="art-lines" />
        </span>
        <span className="course-card-content">
          <span className="course-topline">
            <Badge variant="outline" className={`course-level-badge level-${course.accent}`}>
              <span className={`level-dot dot-${course.accent}`} />{course.level}
            </Badge>
            {course.duration && <Badge variant="secondary" className="course-duration-badge">{course.duration}</Badge>}
          </span>
          <strong>{course.title}</strong>
          {course.description && <span className="course-description">{course.description}</span>}
          <span className="course-progress-row">
            <CourseProgress value={course.progress} />
            <span>{course.progress}%</span>
          </span>
        </span>
      </Button>
      {onSave && <IconButton className="course-menu" label={saveLabel ?? `Add ${course.title}`} onClick={onSave}>
        <Plus size={18} />
      </IconButton>}
    </Card>
  )
}
