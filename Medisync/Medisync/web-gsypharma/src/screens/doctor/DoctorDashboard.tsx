import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';

export const DoctorDashboard: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="container section">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-heading glow-text text-white">Doctor Dashboard</h1>
        <Button variant="outline" size="sm" onClick={() => navigate('/')}>Logout</Button>
      </div>

      <div className="roles-grid">
        <Card>
          <h3 className="text-white mb-2 text-xl font-heading">Current Patient</h3>
          <p className="text-muted">John Doe - Waiting for consultation.</p>
        </Card>
        <Card>
          <h3 className="text-white mb-2 text-xl font-heading">My Schedule</h3>
          <p className="text-muted">8 appointments remaining today.</p>
        </Card>
      </div>
    </div>
  );
};
