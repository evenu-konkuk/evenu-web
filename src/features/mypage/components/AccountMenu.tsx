interface MenuItem {
  id: string
  label: string
  icon: string
  danger?: boolean
  onClick: () => void
}

interface AccountMenuProps {
  items: MenuItem[]
}

export default function AccountMenu({ items }: AccountMenuProps) {
  return (
    <div className="mt-6 border-t border-background-200 pt-1">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={item.onClick}
          className="flex w-full cursor-pointer items-center gap-3 border-b border-background-200 px-1 py-[18px] text-left last:border-b-0 hover:bg-background-100"
        >
          <i className={`${item.icon} text-[17px] ${item.danger ? 'text-primary-500' : 'text-foreground-400'}`} />
          <span className={`flex-1 text-[13.5px] font-medium ${item.danger ? 'text-primary-600' : 'text-foreground-800'}`}>
            {item.label}
          </span>
          <i className="ri-arrow-right-s-line text-[18px] text-foreground-300" />
        </button>
      ))}
    </div>
  )
}
