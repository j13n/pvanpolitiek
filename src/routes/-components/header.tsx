import { ModeToggle } from '@/components/custom/mode-toggle'
import { P } from '@/components/custom/p'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Link } from '@tanstack/react-router'
import { MenuIcon } from 'lucide-react'
import { useState } from 'react'

const navigation = [
  { name: 'Thuis', href: '/' },
  { name: 'Over', href: '/over' },
]

export function Header() {
  const [open, setOpen] = useState(false)

  return (
    <header>
      <nav
        aria-label="navigation"
        className="mx-auto flex max-w-7xl items-center justify-between p-6 lg:px-8"
      >
        <div className="flex lg:flex-1">
          <a href="/" className="-m-1.5 p-1.5">
            <span className="sr-only">P van Politiek</span>
            <P className="h-16 w-auto dark:hidden" />
            <P className="h-16 w-auto hidden dark:block text-white" />
          </a>
        </div>
        <div className="flex lg:hidden z-10">
          <Button size="icon" variant="outline" onClick={() => setOpen(true)}>
            <span className="sr-only">Open main menu</span>
            <MenuIcon aria-hidden="true" className="size-6" />
          </Button>
        </div>
        <div className="hidden lg:flex lg:gap-x-12">
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className="text-sm/6 font-semibold text-gray-900 dark:text-white"
            >
              {item.name}
            </Link>
          ))}
        </div>
        <div className="hidden lg:flex lg:flex-1 lg:justify-end z-10">
          <ModeToggle />
        </div>
      </nav>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left">
          <SheetHeader className="p-6">
            <SheetTitle hidden>P van Politiek Menu</SheetTitle>
            <div className="flex justify-between">
              <P className="h-16 w-auto dark:hidden" />
              <P className="h-16 w-auto hidden dark:block text-white" />
              <ModeToggle />
            </div>
          </SheetHeader>
          <div className="flex flex-col gap-2 p-6 lg:px-8">
            {navigation.map((item) => (
              <Link
                to={item.href}
                className="text-sm/6 font-semibold text-gray-900 dark:text-white py-2 hover:underline"
              >
                {item.name}
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  )
}
