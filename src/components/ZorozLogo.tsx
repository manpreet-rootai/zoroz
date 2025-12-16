import React from 'react'

interface ZorozLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

export const ZorozLogo: React.FC<ZorozLogoProps> = ({ 
  size = 'md', 
  className = '' 
}) => {
  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-16 h-16',
    lg: 'w-24 h-24',
    xl: 'w-32 h-32'
  }

  return (
    <div className={`${sizeClasses[size]} ${className} relative`}>
      <img
        src="/logo.png"
        alt="Zoroz Logo"
        className="w-full h-full object-contain"
      />
    </div>
  )
}
