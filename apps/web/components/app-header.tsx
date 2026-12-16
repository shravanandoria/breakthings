import { useState } from "react"
import { BookOpen, Compass, Layers3, Menu, Sparkles } from "lucide-react"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@workspace/ui/components/sheet"

const navigation = [
  { view: "learn", label: "Create a course", icon: Sparkles },
  { view: "paths", label: "My paths", icon: BookOpen },
  { view: "explore", label: "Explore", icon: Compass },
] as const

export type AppView = (typeof navigation)[number]["view"] | "profile"

type NavigationProps = {
  view: AppView
  courseCount: number
  onNavigate: (view: AppView) => void
}

function Navigation({ view, courseCount, onNavigate, className }: NavigationProps & { className: string }) {
  return (
    <nav className={className} aria-label="Main navigation">
      {navigation.map(({ view: destination, label, icon: Icon }) => (
        <Button key={destination} variant="ghost" className="nav-item"
          aria-current={view === destination ? "page" : undefined} onClick={() => onNavigate(destination)}>
          <Icon /> {label}
          {destination === "paths" && <Badge variant="secondary" className="nav-count">{courseCount}</Badge>}
        </Button>
      ))}
    </nav>
  )
}

export function ProfileAvatar({ large = false }: { large?: boolean }) {
  return <Avatar className={large ? "profile-avatar profile-avatar-large" : "profile-avatar"}><AvatarFallback>S</AvatarFallback></Avatar>
}

export function AppHeader({ view, courseCount, onNavigate }: NavigationProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="topbar">
      <div className="page-container topbar-inner">
        <Button variant="ghost" className="brand" aria-label="Breakthings home" onClick={() => onNavigate("learn")}>
          <span className="brand-mark"><Layers3 className="size-5" strokeWidth={2.4} /></span>
          <span>breakthings<span className="brand-period">.</span></span>
        </Button>
        <Navigation className="main-nav" view={view} courseCount={courseCount} onNavigate={onNavigate} />
        <div className="topbar-actions">
          <Button className="profile-button" variant="ghost" aria-label="Open profile"
            aria-current={view === "profile" ? "page" : undefined} onClick={() => onNavigate("profile")}>
            <ProfileAvatar /><span className="profile-name">Shravan</span>
          </Button>
          <div className="mobile-navigation">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger render={<Button variant="outline" size="icon-lg" aria-label="Open navigation" />}>
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent className="navigation-sheet">
                <SheetHeader><SheetTitle>Navigation</SheetTitle></SheetHeader>
                <Navigation className="sheet-nav" view={view} courseCount={courseCount} onNavigate={(destination) => {
                  setMenuOpen(false)
                  onNavigate(destination)
                }} />
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}
