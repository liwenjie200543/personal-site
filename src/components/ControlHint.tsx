'use client'

import * as Tooltip from '@radix-ui/react-tooltip'
import type { ReactElement } from 'react'

export function ControlHint({ text, children }: { text: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={8} collisionPadding={12} className="control-hint">
          {text}
          <Tooltip.Arrow width={12} height={6}/>
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

export { Provider as HintProvider } from '@radix-ui/react-tooltip'
