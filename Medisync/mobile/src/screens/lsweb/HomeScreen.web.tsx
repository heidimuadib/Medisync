import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.web';
import { fetchPatientActivity, fetchPatientHealthTips } from '../../services/patientService.web';

interface Activity {
  id: string;
  title: string;
  time: string;
  description: string;
}

interface HealthTip {
  id: string;
  title: string;
  content: string;
}

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const [activity, setActivity] = useState<Activity[]>([]);
  const [healthTips, setHealthTips] = useState<HealthTip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const fetchedActivity = await fetchPatientActivity();
      const fetchedHealthTips = await fetchPatientHealthTips();

      setActivity(fetchedActivity as Activity[]);
      setHealthTips(fetchedHealthTips as HealthTip[]);
    } catch (error) {
      console.error('Error fetching home screen data:', error);
      alert('Failed to load home screen data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    await logout();
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <div className="loading-text">Loading home screen...</div>
        <style dangerouslySetInnerHTML={{
          __html: `
            .loading-container {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              background: #f8fafc;
            }
            .loading-spinner {
              width: 40px;
              height: 40px;
              border: 4px solid #e2e8f0;
              border-top: 4px solid #3b82f6;
              border-radius: 50%;
              animation: spin 1s linear infinite;
              margin-bottom: 16px;
            }
            .loading-text {
              font-size: 18px;
              color: #64748b;
              font-weight: 500;
            }
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `
        }} />
      </div>
    );
  }

  return (
    <div className="home-container">
      <div className="home-header">
        <h1 className="welcome-text">Welcome back, {user?.email}!</h1>
        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div className="home-content">
        <div className="home-section">
          <h2 className="section-title">Quick Actions</h2>
          <div className="quick-actions">
            <button className="action-card">
              <div className="action-icon">🏥</div>
              <div className="action-title">Book Appointment</div>
              <div className="action-subtitle">Schedule with a doctor</div>
            </button>
            
            <button className="action-card">
              <div className="action-icon">💬</div>
              <div className="action-title">Chat Support</div>
              <div className="action-subtitle">Get help instantly</div>
            </button>
            
            <button className="action-card">
              <div className="action-icon">📋</div>
              <div className="action-title">View Records</div>
              <div className="action-subtitle">Check your history</div>
            </button>
            
            <button className="action-card">
              <div className="action-icon">🔔</div>
              <div className="action-title">Notifications</div>
              <div className="action-subtitle">Stay updated</div>
            </button>
          </div>
        </div>

        <div className="home-section">
          <h2 className="section-title">Recent Activity</h2>
          <div className="activity-list">
          {activity.length > 0 ? (
            activity.map((item) => (
                <div key={item.id} className="activity-item">
                  <div className="activity-content">
                    <div className="activity-title">{item.title}</div>
                    <div className="activity-description">{item.description}</div>
                  </div>
                  <div className="activity-time">{item.time}</div>
                </div>
            ))
          ) : (
              <div className="empty-state">
                <div className="empty-icon">📊</div>
                <div className="empty-text">No recent activity</div>
                <div className="empty-subtext">Your activity will appear here</div>
              </div>
            )}
          </div>
        </div>

        <div className="home-section">
          <h2 className="section-title">Health Tips</h2>
          <div className="health-tips">
          {healthTips.length > 0 ? (
            healthTips.map((tip) => (
                <div key={tip.id} className="health-tip-card">
                  <h3 className="tip-title">{tip.title}</h3>
                  <p className="tip-content">{tip.content}</p>
                </div>
            ))
          ) : (
              <div className="empty-state">
                <div className="empty-icon">💡</div>
                <div className="empty-text">No health tips available</div>
                <div className="empty-subtext">Check back later for updates</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          .home-container {
            min-height: 100vh;
            background: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .home-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 24px 32px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
          }
          
          .welcome-text {
            font-size: 24px;
            font-weight: 600;
            margin: 0;
          }
          
          .logout-button {
            background: rgba(255, 255, 255, 0.2);
            color: white;
            border: 1px solid rgba(255, 255, 255, 0.3);
            padding: 10px 20px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 500;
            transition: all 0.3s ease;
          }
          
          .logout-button:hover {
            background: rgba(255, 255, 255, 0.3);
            border-color: rgba(255, 255, 255, 0.5);
          }
          
          .home-content {
            max-width: 1200px;
            margin: 0 auto;
            padding: 32px;
          }
          
          .home-section {
            margin-bottom: 40px;
          }
          
          .section-title {
            font-size: 20px;
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 20px;
            padding-bottom: 8px;
            border-bottom: 2px solid #e2e8f0;
          }
          
          .quick-actions {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 20px;
          }
          
          .action-card {
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 24px;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
            border: none;
            outline: none;
          }
          
          .action-card:hover {
            transform: translateY(-4px);
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
            border-color: #667eea;
          }
          
          .action-icon {
            font-size: 32px;
            margin-bottom: 12px;
          }
          
          .action-title {
            font-size: 16px;
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 6px;
          }
          
          .action-subtitle {
            font-size: 14px;
            color: #64748b;
          }
          
          .activity-list {
            background: white;
            border-radius: 12px;
            border: 1px solid #e2e8f0;
            overflow: hidden;
          }
          
          .activity-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 16px 20px;
            border-bottom: 1px solid #f1f5f9;
            transition: background-color 0.2s ease;
          }
          
          .activity-item:last-child {
            border-bottom: none;
          }
          
          .activity-item:hover {
            background-color: #f8fafc;
          }
          
          .activity-content {
            flex: 1;
          }
          
          .activity-title {
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 4px;
          }
          
          .activity-description {
            font-size: 14px;
            color: #64748b;
          }
          
          .activity-time {
            font-size: 12px;
            color: #94a3b8;
            white-space: nowrap;
            margin-left: 16px;
          }
          
          .health-tips {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
          }
          
          .health-tip-card {
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 20px;
            transition: all 0.3s ease;
          }
          
          .health-tip-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
          }
          
          .tip-title {
            font-size: 16px;
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 12px;
            margin-top: 0;
          }
          
          .tip-content {
            font-size: 14px;
            color: #64748b;
            line-height: 1.6;
            margin: 0;
          }
          
          .empty-state {
            text-align: center;
            padding: 40px 20px;
            color: #64748b;
          }
          
          .empty-icon {
            font-size: 48px;
            opacity: 0.7;
            margin-bottom: 12px;
          }
          
          .empty-text {
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 6px;
          }
          
          .empty-subtext {
            font-size: 14px;
          }
          
          @media (max-width: 768px) {
            .home-header {
              padding: 20px;
              flex-direction: column;
              gap: 16px;
              text-align: center;
            }
            
            .home-content {
              padding: 20px;
            }
            
            .quick-actions {
              grid-template-columns: 1fr;
            }
            
            .health-tips {
              grid-template-columns: 1fr;
            }
          }
        `
      }} />
    </div>
  );
}

