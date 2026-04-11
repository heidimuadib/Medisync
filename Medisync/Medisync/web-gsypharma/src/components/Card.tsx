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
  glowOnHover = false
}) => {
  return (
    <div className={`card glass-panel ${glowOnHover ? 'card-glow' : ''} ${className}`}>
      {children}
    </div>
  );
};
