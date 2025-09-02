export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  children: React.ReactNode
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  children,
  disabled,
  className = '',
  ...props
}) => {
  const baseStyles = `
    inline-flex items-center justify-center font-medium rounded-md
    transition-all duration-150 cubic-bezier(0.4,0,0.2,1)
    focus:outline-none focus:ring-2 focus:ring-offset-2
    disabled:opacity-50 disabled:cursor-not-allowed
    relative overflow-hidden
  `

  const variants = {
    primary: `
      bg-primary hover:bg-primary/90 active:bg-primary/80
      text-primary-foreground shadow-lg hover:shadow-xl hover:shadow-primary/25
      focus:ring-primary/50 border border-primary/20
      hover:scale-105 active:scale-95
    `,
    secondary: `
      bg-secondary hover:bg-secondary/80 active:bg-secondary/70
      text-secondary-foreground shadow-md hover:shadow-lg
      focus:ring-secondary/50 border border-secondary/20
      hover:scale-105 active:scale-95
    `,
    outline: `
      border border-border hover:border-primary/50
      bg-transparent hover:bg-primary/10 active:bg-primary/20
      text-foreground hover:text-primary focus:ring-primary/50
      hover:scale-105 active:scale-95
    `,
    ghost: `
      bg-transparent hover:bg-muted/50 active:bg-muted/70
      text-foreground focus:ring-primary/50
      hover:scale-105 active:scale-95
    `,
    danger: `
      bg-destructive hover:bg-destructive/90 active:bg-destructive/80
      text-white shadow-lg hover:shadow-xl hover:shadow-destructive/25
      focus:ring-destructive/50 border border-destructive/20
      hover:scale-105 active:scale-95
    `,
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-sm gap-1.5',
    md: 'px-4 py-2 text-base gap-2',
    lg: 'px-6 py-3 text-lg gap-2.5',
  }

  return (
    <button
      type="button"
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      <span className={loading ? 'opacity-0' : 'opacity-100'}>
        {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
        {children}
        {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
      </span>
    </button>
  )
}
