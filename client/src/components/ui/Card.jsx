import { clsx } from 'clsx'

export default function Card({ className, children, ...props }) {
  return (
    <div
      className={clsx(
        'bg-white dark:bg-[#111827] rounded-2xl card-shadow border border-gray-100 dark:border-[#273244] p-5 transition-colors duration-200',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
