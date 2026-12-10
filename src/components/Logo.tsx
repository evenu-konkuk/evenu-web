interface LogoProps {
  /** Tailwind 글자 크기 클래스 (예: text-2xl, text-[46px]) */
  size?: string
}

export default function Logo({ size = 'text-2xl' }: LogoProps) {
  return (
    <span
      className={`inline-flex select-none items-baseline font-heading font-extrabold leading-none tracking-[-0.04em] ${size}`}
    >
      <span className="text-foreground-950">evenu</span>
      <span className="ml-[3px] text-primary-500">.</span>
    </span>
  )
}
