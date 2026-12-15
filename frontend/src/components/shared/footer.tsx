import { Check } from 'lucide-react'

const currentYear = new Date().getFullYear()

function Footer() {
  return (
    <footer className="mt-12 border-t border-border/70 py-6 sm:mt-16">
      <div className="flex flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-4" strokeWidth={3} aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold text-foreground">CoreTask</p>
            <p className="text-xs">Keep your day moving, one task at a time.</p>
          </div>
        </div>
        <p>© {currentYear} CoreTask. All rights reserved.</p>
      </div>
    </footer>
  )
}

export default Footer
