import authStore from '@/features/auth/store/auth'
import { Check, LogOut, Settings, User } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useQueryClient } from '@tanstack/react-query'

import { Link } from 'react-router'
import { ModeToggle } from './mode-toggle'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import NotificationsMenu from '@/features/notifications/NotificationsMenu'
import { authService } from '@/features/auth/services/auth'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

function Navbar() {
  const user = authStore((state) => state.user)
  const queryClient = useQueryClient()
  const avatarFallBack =
    user?.first_name && user.last_name
      ? `${user?.first_name.charAt(0)}${' '}${user.last_name.charAt(0)}`
      : `${
          user?.username.includes('_')
            ? user.username
                .split('_')
                .map((part) => part.charAt(0))
                .join('')
                .toUpperCase()
            : user?.username.slice(0, 2).toUpperCase()
        }`

  const handleSignOut = async () => {
    try {
      await authService.signOut()
      queryClient.clear()
    } catch (error) {
      console.error('Could not sign out.', error)
      toast.error('Could not sign out. Please try again.')
    }
  }

  return (
    <header className="sticky top-0 z-50 mb-8 border-b border-border/70 backdrop-blur-3xl">
      <nav
        className="mx-auto flex min-h-18 max-w-6xl flex-wrap items-center justify-between gap-y-2 px-4 py-2 sm:px-6"
        aria-label="Main navigation"
      >
        <Link
          to="/tasks"
          className="group flex items-center gap-3 rounded-lg outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="CoreTask, tasks"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform group-hover:scale-[1.03]">
            <Check className="size-4.5" strokeWidth={3} aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">CoreTask</span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-3">
          <ModeToggle compactOnMobile />
          <NotificationsMenu />
          <div className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />

          <div className="mr-1 hidden items-center text-sm md:flex">
            <span className="text-muted-foreground">Your workspace</span>
            <span className="ml-1.5 font-semibold text-foreground">{user?.username}</span>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon-lg" className="rounded-full">
                  <Avatar size="lg">
                    <AvatarImage src={user?.avatar?.image} alt={`@${user?.username}`} />
                    <AvatarFallback>{avatarFallBack}</AvatarFallback>
                  </Avatar>
                </Button>
              }
            />
            <DropdownMenuContent className="w-12">
              <DropdownMenuGroup>
                <DropdownMenuItem>
                  <User />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Settings />
                  Settings
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem variant="destructive" onClick={() => void handleSignOut()}>
                  <LogOut />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
