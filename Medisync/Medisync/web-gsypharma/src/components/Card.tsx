import React from 'react';
import './Card.css';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  glowOnHover?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  // Kept so existing callers keep compiling. It no longer adds any shadow (spec §3).
  glowOnHover = false,
}) => {
  void glowOnHover;
  return (
    <div className={`card ${className}`}>
      {children}
    </div>
  );
};
