import type { ComponentType, SVGProps } from "react"

type IconSlotProps = {
  icon: ComponentType<SVGProps<SVGSVGElement>>
  size?: number
  className?: string
}

export default function IconSlot({ icon: Icon, size = 20, className = "" }: IconSlotProps) {
  return (
    <Icon
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-hidden
    />
  )
}