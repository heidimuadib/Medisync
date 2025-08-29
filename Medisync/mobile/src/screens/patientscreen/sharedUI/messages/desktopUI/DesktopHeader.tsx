import React from 'react';

type Props = {
  title: string;
  userName?: string;
  initials?: string;
};

export default function DesktopHeader({ title, userName, initials }: Props) {
  return (
    <div className="desktop-header">
      <div className="desktop-header-title">{title}</div>
      <div className="desktop-user-info">
        <div className="desktop-user-name">{userName}</div>
        <div className="desktop-user-avatar">
          <div className="desktop-user-avatar-text">{initials}</div>
        </div>
      </div>
    </div>
  );
}
