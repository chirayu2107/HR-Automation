import * as React from 'react'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'glass-input w-full min-w-0 file:text-foreground placeholder:text-muted-foreground/50 selection:bg-primary/30 antialiased',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
