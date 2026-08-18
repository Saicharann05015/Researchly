import { clsx } from 'clsx'

export default function Card({ className, children, ...props }) {
  return (
    <div
      className={clsx(
        'bg-white rounded-2xl card-shadow border border-gray-100 p-5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
