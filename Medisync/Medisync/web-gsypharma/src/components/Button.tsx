import React from 'react';
import './Button.css';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'glass' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  children,
  fullWidth = false,
  className = '',
  ...props
}) => {
  // 'glass' stays accepted so existing callers keep compiling, but it
  // renders as the solid secondary button (spec §3), not re-skinned.
  const resolvedVariant = variant === 'glass' ? 'secondary' : variant;
  const baseClass = 'btn';
  const variantClass = `btn-${resolvedVariant}`;
  const sizeClass = `btn-${size}`;
  const widthClass = fullWidth ? 'btn-full' : '';

  return (
    <button
      className={`${baseClass} ${variantClass} ${sizeClass} ${widthClass} ${className}`}
      {...props}>
      {children}
    </button>
  );
};
