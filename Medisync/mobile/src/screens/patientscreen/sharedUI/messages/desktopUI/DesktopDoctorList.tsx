import React from 'react';
import type { DesktopDoctor } from './types';

type Props = {
  doctors: DesktopDoctor[];
  onSelect: (doctor: DesktopDoctor) => void;
};

export default function DesktopDoctorList({ doctors, onSelect }: Props) {
  if (doctors.length === 0) {
    return (
      <div className="desktop-empty">
        <div className="desktop-empty-icon">👨‍⚕️</div>
        <div className="desktop-empty-title">No doctors available</div>
        <div className="desktop-empty-sub">Check your network connection or try refreshing</div>
      </div>
    );
  }

  return (
    <div className="desktop-list">
      {doctors.map(doctor => (
        <div className="desktop-row" key={doctor.id} onClick={() => onSelect(doctor)}>
          <div className="desktop-avatar">
            <div className="desktop-avatar-text">
              {doctor.first_name.charAt(0)}{doctor.last_name.charAt(0)}
            </div>
          </div>
          <div className="desktop-row-main">
            <div className="desktop-row-name">Dr. {doctor.first_name} {doctor.last_name}</div>
            <div className="desktop-row-sub">{doctor.specialization}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
