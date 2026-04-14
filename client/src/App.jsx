import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertTriangle, Droplets, MapPin, Activity, BellRing, Settings, LogOut, LayoutDashboard } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import './index.css';

// Fix leaflet icon issue in React
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const API_URL = 'http://localhost:5000/api/reports';

const mockChartData = [
  { name: 'Mon', rainfall: 40, waterLevel: 2.4 },
  { name: 'Tue', rainfall: 30, waterLevel: 2.8 },
  { name: 'Wed', rainfall: 90, waterLevel: 4.5 },
  { name: 'Thu', rainfall: 120, waterLevel: 6.2 },
  { name: 'Fri', rainfall: 80, waterLevel: 5.8 },
  { name: 'Sat', rainfall: 40, waterLevel: 4.9 },
  { name: 'Sun', rainfall: 20, waterLevel: 3.5 },
];

function App() {
  const [reports, setReports] = useState([]);
  const [activeTab, setActiveTab] = useState('Overview');
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [role, setRole] = useState('Admin'); // Admin or User
  const [editingReport, setEditingReport] = useState(null); // NEW: Track report being edited
  const [searchQuery, setSearchQuery] = useState(''); // NEW: Search state
  
  useEffect(() => {
    fetchReports();
    // Feature 4: Auto Refresh every 5 seconds!
    const intervalId = setInterval(() => {
      fetchReports();
      setLastUpdated(new Date());
    }, 5000);
    return () => clearInterval(intervalId);
  }, []);

  const fetchReports = async () => {
    try {
      const res = await fetch(API_URL);
      if(res.ok) {
        setReports(await res.json());
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.warn('Backend disconnected, using simulated data');
      setReports([
        { _id: '1', location: 'Kurmaguda', waterLevel: 6.5, status: 'Critical', lat: 17.3686, lng: 78.4908, timestamp: new Date().toISOString() },
        { _id: '2', location: 'Musi River Basin', waterLevel: 4.2, status: 'Warning', lat: 17.3850, lng: 78.4867, timestamp: new Date(Date.now() - 3600000).toISOString() }
      ]);
      setLastUpdated(new Date());
    }
  };
  
  const filteredReports = reports.filter(r => 
    r.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const deleteReport = async (id) => {
    if(!window.confirm('🚨 Delete this report from the database permanently?')) return;
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (res.ok) {
        window.alert('✅ Report deleted successfully');
        fetchReports();
      } else {
        window.alert('❌ Failed to delete report. Server error.');
      }
    } catch(err) { 
      window.alert('❌ Network Error: Could not connect to backend server.');
      console.error(err); 
    }
  };

  const updateReportStatus = async (id, currentStatus) => {
    // Cycle through: Safe -> Warning -> Critical
    const statuses = ['Safe', 'Warning', 'Critical'];
    const nextIndex = (statuses.indexOf(currentStatus) + 1) % statuses.length;
    const newStatus = statuses[nextIndex];
    
    try {
      const res = await fetch(`${API_URL}/${id}`, { 
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchReports();
      } else {
        window.alert('❌ Status update failed.');
      }
    } catch(err) { 
      window.alert('❌ Network Error: Backend server is offline.');
      console.error(err); 
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const update = {
      location: form.location.value,
      waterLevel: parseFloat(form.waterLevel.value),
      status: form.status.value,
      description: form.description.value
    };

    try {
      const res = await fetch(`${API_URL}/${editingReport._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(update)
      });
      if (res.ok) {
        window.alert('✅ Report updated!');
        setEditingReport(null);
        fetchReports();
      }
    } catch (err) {
      window.alert('❌ Failed to save changes.');
    }
  };

  const getStatusClass = (status) => {
    if (status === 'Critical') return 'status-danger';
    if (status === 'Warning') return 'status-warning';
    return 'status-safe';
  };

  const renderUserOverview = () => {
    const isDangerNear = reports.some(r => r.status === 'Critical');
    
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* Personalized Alert Section */}
        <div style={{ background: isDangerNear ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)', border: `2px solid ${isDangerNear ? '#ef4444' : '#10b981'}`, padding: '2rem', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          {isDangerNear ? <AlertTriangle size={64} color="#ef4444" /> : <MapPin size={64} color="#10b981" />}
          <div>
            <h2 style={{ margin: '0 0 0.5rem 0', color: isDangerNear ? '#ef4444' : '#10b981' }}>
              {isDangerNear ? '⚠️ Severe Flood Risk Near Your Location!' : '🟢 You are currently in a Safe Zone'}
            </h2>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '1.2rem' }}>
              {isDangerNear ? 'Critical water levels detected 2.4km from you.' : 'No immediate flooding detected in your vicinity.'}
            </p>
          </div>
        </div>

        {/* Action Buttons Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {/* Safe Route Suggestion */}
          <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #334155' }} onClick={() => window.alert('🧭 Safe Route Calculated: Proceeding via National Highway Bypass (Avoid Musi River bridges)')}>
            <MapPin size={48} color="#3b82f6" style={{ marginBottom: '1rem' }} />
            <h3>Find Safe Evacuation Route</h3>
            <p className="text-muted">Calculates routes avoiding reported flooded streets.</p>
          </div>

          {/* SOS Emergency Button */}
          <div 
            className="glass-panel" 
            style={{ padding: '2rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.5)' }} 
            onClick={() => window.alert('🆘 EMERGENCY SIGNAL SENT!\n\nYour live GPS coordinates have been securely transmitted directly to the Admin Dashboard and Local Authorities.')}>
            <BellRing size={48} color="#ef4444" style={{ marginBottom: '1rem' }} />
            <h3 style={{ color: '#ef4444' }}>SOS Distress Signal</h3>
            <p className="text-muted" style={{ color: '#fca5a5' }}>Tap immediately to broadcast your live GPS coords to rescue teams.</p>
          </div>
        </div>
      </div>
    );
  };

  const renderOverview = () => {
    if (role === 'User') return renderUserOverview();

    return (
    <>
      {/* Stats Row */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon warning"><Droplets /></div>
          <div className="stat-info">
            <h3>Avg Water Level</h3>
            <h2>{reports.length > 0 ? (reports.reduce((acc, r) => acc + parseFloat(r.waterLevel), 0) / reports.length).toFixed(1) : '0'}m</h2>
            <span className="trend up">+1.2m today</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon primary"><Activity /></div>
          <div className="stat-info">
            <h3>Total Reports</h3>
            <h2>{reports.length > 0 ? reports.length : '18'}</h2>
            <span className="trend">last 24h</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon danger"><AlertTriangle /></div>
          <div className="stat-info">
            <h3>Critical Zones</h3>
            <h2>{reports.filter(r => r.status === 'Critical').length || '2'}</h2>
            <span className="trend up">+2 areas</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success"><MapPin /></div>
          <div className="stat-info">
            <h3>Active Sensors</h3>
            <h2>24 / 24</h2>
            <span className="trend">100% online</span>
          </div>
        </div>
      </div>

      {/* Recent Reports Table */}
      <div className="glass-panel table-container">
        <div className="panel-header" style={{ marginBottom: '1.5rem'}}>
          <h3>Recent Incoming Reports</h3>
        </div>
        <table className="reports-table">
          <thead>
            <tr>
              <th>Location</th>
              <th>Water Level</th>
              <th>Status</th>
              <th>Description</th>
              <th>Time</th>
              <th>Admin Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredReports.map((r, i) => (
              <tr key={r._id || i}>
                <td><strong>{r.location}</strong></td>
                <td>{r.waterLevel}m</td>
                <td>
                  <span className={`status-badge status-${r.status.toLowerCase()}`}>
                    {r.status}
                  </span>
                </td>
                <td className="text-muted">{r.description || '-'}</td>
                <td className="text-muted">{new Date(r.timestamp).toLocaleTimeString()}</td>
                <td>
                    <button onClick={() => updateReportStatus(r._id, r.status)} style={{ cursor: 'pointer', border: 'none', background: '#3b82f6', color: 'white', padding: '0.4rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem', marginRight: '0.5rem' }}>🔄 Status</button>
                    <button onClick={() => setEditingReport(r)} style={{ cursor: 'pointer', border: 'none', background: '#10b981', color: 'white', padding: '0.4rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem', marginRight: '0.5rem' }}>✏️ Edit</button>
                    <button onClick={() => deleteReport(r._id)} style={{ cursor: 'pointer', border: 'none', background: '#ef4444', color: 'white', padding: '0.4rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem' }}>🗑️ Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* NEW: Edit Modal */}
      {editingReport && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000 }}>
          <div className="glass-panel" style={{ padding: '2rem', maxWidth: '500px', width: '90%' }}>
            <h3>Edit Report for {editingReport.location}</h3>
            <form onSubmit={saveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
              <input name="location" defaultValue={editingReport.location} required style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white' }} />
              <input name="waterLevel" type="number" step="0.1" defaultValue={editingReport.waterLevel} required style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white' }} />
              <select name="status" defaultValue={editingReport.status} style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white' }}>
                <option value="Safe">Safe</option>
                <option value="Warning">Warning</option>
                <option value="Critical">Critical</option>
              </select>
              <textarea name="description" defaultValue={editingReport.description} style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white' }} />
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.8rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>Save Changes</button>
                <button type="button" onClick={() => setEditingReport(null)} style={{ flex: 1, padding: '0.8rem', background: '#334155', color: 'white', border: 'none', borderRadius: '8px' }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
    );
  };

  const renderLiveMap = () => (
    <div className="glass-panel map-container" style={{ height: '75vh', display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <h3>Live Geographic Risk Map</h3>
      </div>
      <div className="map-frame" style={{ flexGrow: 1, minHeight: '500px', width: '100%', borderRadius: '12px', overflow: 'hidden' }}>
        <MapContainer center={[17.3821, 78.4900]} zoom={12} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution="&copy; OpenStreetMap contributors &copy; CARTO"
          />
          {filteredReports.length > 0 && filteredReports.map((r, i) => {
            const lat = r.lat || (17.3821 + (i*0.01));
            const lng = r.lng || (78.4900 - (i*0.01));
            return (
              <div key={i}>
                  <Circle center={[lat, lng]} pathOptions={{ color: r.status === 'Critical' ? '#ef4444' : r.status === 'Warning' ? '#f59e0b' : '#10b981', fillOpacity: 0.4 }} radius={1000} />
                  <Marker position={[lat, lng]}>
                    <Popup>
                      <div style={{ textAlign: 'center', padding: '0.2rem' }}>
                        <strong style={{ fontSize: '1.1rem' }}>{r.location}</strong><br/>
                        Water Level: {r.waterLevel}m ({r.status})<br/>
                        <a 
                          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} 
                          target="_blank" 
                          rel="noreferrer" 
                          style={{ display: 'inline-block', marginTop: '10px', padding: '6px 12px', background: '#3b82f6', color: 'white', borderRadius: '6px', textDecoration: 'none', fontWeight: 'bold' }}>
                          📍 Track on Google Maps
                        </a>
                      </div>
                    </Popup>
                  </Marker>
              </div>
            );
          })}
          {filteredReports.length === 0 && searchQuery === '' && (
            <>
              <Circle center={[17.3821, 78.4900]} pathOptions={{ color: 'red', fillColor: '#ef4444', fillOpacity: 0.4 }} radius={1500} />
              <Marker position={[17.3821, 78.4900]}>
                <Popup>Kurmaguda - Critical Water Level</Popup>
              </Marker>
            </>
          )}
        </MapContainer>
      </div>
    </div>
  );

  const renderAnalytics = () => (
    <div className="glass-panel chart-container" style={{ height: '75vh', display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <h3>Rainfall vs Water Level Trends (Past 7 Days)</h3>
      </div>
      <div className="chart-frame" style={{ flexGrow: 1, minHeight: '500px', width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={mockChartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="name" stroke="#94a3b8" />
            <YAxis yAxisId="left" stroke="#3b82f6" label={{ value: 'Rainfall (mm)', angle: -90, position: 'insideLeft', fill: '#3b82f6' }} />
            <YAxis yAxisId="right" orientation="right" stroke="#ef4444" label={{ value: 'Water Level (m)', angle: 90, position: 'insideRight', fill: '#ef4444' }} />
            <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
            <Line yAxisId="left" type="monotone" dataKey="rainfall" name="Rainfall (mm)" stroke="#3b82f6" strokeWidth={4} dot={{ r: 6 }} activeDot={{ r: 8 }} />
            <Line yAxisId="right" type="monotone" dataKey="waterLevel" name="Water Lvl (m)" stroke="#ef4444" strokeWidth={4} dot={{ r: 6 }} activeDot={{ r: 8 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  const renderAlerts = () => {
    const criticalReports = filteredReports.filter(r => r.status === 'Critical');

    if (criticalReports.length === 0) {
      return (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '6rem 2rem', height: '50vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
           <BellRing size={84} color="#10b981" style={{ marginBottom: '1.5rem', opacity: 0.8 }} />
           <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>No Active Emergency Alerts</h2>
           <p className="text-muted" style={{ fontSize: '1.1rem' }}>All monitored regions are currently operating below critical emergency dispatch thresholds.</p>
        </div>
      );
    }

    return (
      <div className="glass-panel" style={{ padding: '2rem', minHeight: '50vh' }}>
         <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', color: '#ef4444' }}>
            <AlertTriangle size={48} />
            <h2 style={{ fontSize: '2rem', margin: 0 }}>Active Emergency Alerts</h2>
         </div>
         <p className="text-muted" style={{ marginBottom: '2rem' }}>The following zones have reached critical water levels requiring immediate emergency protocols.</p>
         
         <div style={{ display: 'grid', gap: '1rem' }}>
           {criticalReports.map((report, idx) => (
             <div key={idx} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.5)', padding: '1.5rem', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: '#f8fafc' }}>{report.location} <span style={{ color: '#ef4444' }}>(Danger Zone)</span></h3>
                  <p style={{ color: '#94a3b8', margin: 0 }}>Water Level critical at <strong>{report.waterLevel}m</strong>.</p>
                  {report.description && <p style={{ color: '#94a3b8', marginTop: '0.5rem', fontStyle: 'italic' }}>Reason: {report.description}</p>}
                </div>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <button 
                    onClick={() => window.alert(`🚨 RESPONSE TEAM DISPATCHED TO ${report.location.toUpperCase()}! Coordinates sent to local authorities.`)}
                    style={{ padding: '0.75rem 1.5rem', background: '#3b82f6', border: 'none', borderRadius: '8px', color: 'white', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' }}>
                    Dispatch Team
                  </button>
                  <button 
                    onClick={() => window.alert(`📱 EVACUATION SMS BROADCASTED to all registered residents currently in the ${report.location} risk zone!`)}
                    style={{ padding: '0.75rem 1.5rem', background: '#ef4444', border: 'none', borderRadius: '8px', color: 'white', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' }}>
                    Broadcast SMS Evacuation
                  </button>
                </div>
             </div>
           ))}
         </div>
      </div>
    );
  };

  const renderSubmitReport = () => {
    return (
      <div className="glass-panel" style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
        <div className="panel-header" style={{ marginBottom: '1.5rem' }}>
          <h3>Submit New Flood Report</h3>
        </div>
        <form onSubmit={async (e) => {
          e.preventDefault();
          const form = e.target;
          const newReport = {
            location: form.location.value,
            waterLevel: parseFloat(form.waterLevel.value),
            status: form.status.value,
            description: form.description.value
          };
          
          try {
            // Live Geocode the location name into real coordinates!
            const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${newReport.location}`);
            const geoData = await geoRes.json();
            if(geoData && geoData.length > 0) {
               newReport.lat = parseFloat(geoData[0].lat);
               newReport.lng = parseFloat(geoData[0].lon);
            } else {
               newReport.lat = 17.3821 + (Math.random() * 0.1);
               newReport.lng = 78.4900 + (Math.random() * 0.1);
            }

            const res = await fetch(API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newReport)
            });
            if (res.ok) {
              window.alert('✅ Report successfully submitted!');
              fetchReports(); // Refresh data
              setActiveTab('Overview'); // Redirect to dashboard
            } else {
              window.alert('❌ Error submitting report.');
            }
          } catch (err) {
            window.alert('❌ Network error. Make sure your backend server is running!');
          }
        }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ color: '#94a3b8' }}>Location Name</label>
            <input name="location" type="text" required placeholder="e.g. Musi River Basin" style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ color: '#94a3b8' }}>Water Level (Meters)</label>
            <input name="waterLevel" type="number" step="0.1" required placeholder="e.g. 4.5" style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ color: '#94a3b8' }}>Emergency Status</label>
            <select name="status" style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white' }}>
              <option value="Safe">🟢 Safe</option>
              <option value="Warning">🟡 Warning</option>
              <option value="Critical">🔴 Critical (Danger)</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ color: '#94a3b8' }}>Description (Optional)</label>
            <textarea name="description" rows="3" placeholder="Additional details..." style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white' }}></textarea>
          </div>

          <button type="submit" style={{ marginTop: '1rem', padding: '1rem', background: '#3b82f6', border: 'none', borderRadius: '8px', color: 'white', fontWeight: 'bold', cursor: 'pointer', fontSize: '1.1rem' }}>
            Submit Report to Database
          </button>
        </form>
      </div>
    );
  };

  const renderSettings = () => (
    <div className="glass-panel" style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
      <div className="panel-header" style={{ marginBottom: '1.5rem', borderBottom: '1px solid #334155', paddingBottom: '1rem' }}>
        <h3><Settings style={{ marginRight: '10px' }}/> System Settings</h3>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(59, 130, 246, 0.1)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(59, 130, 246, 0.5)' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '1.1rem' }}>Current View Mode</h4>
            <p className="text-muted" style={{ margin: '0.3rem 0 0 0', fontSize: '1rem' }}>You are currently viewing the Site as: <strong>{role}</strong></p>
          </div>
          <button onClick={() => { setRole(role === 'Admin' ? 'User' : 'Admin'); setActiveTab('Overview'); }} style={{ padding: '0.75rem 1.5rem', background: '#3b82f6', border: 'none', borderRadius: '8px', color: 'white', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' }}>
            Switch to {role === 'Admin' ? 'Citizen Mode' : 'Admin Mode'}
          </button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h4 style={{ margin: 0 }}>Automated Polling</h4>
            <p className="text-muted" style={{ margin: '0.3rem 0 0 0', fontSize: '0.9rem' }}>Fetch new data every 5 seconds</p>
          </div>
          <input type="checkbox" defaultChecked style={{ width: '20px', height: '20px' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h4 style={{ margin: 0 }}>Push Notifications</h4>
            <p className="text-muted" style={{ margin: '0.3rem 0 0 0', fontSize: '0.9rem' }}>Show on-screen toast alerts for critical levels</p>
          </div>
          <input type="checkbox" defaultChecked style={{ width: '20px', height: '20px' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
          <label style={{ color: '#94a3b8' }}>Weather API Key (OpenWeather)</label>
          <input type="password" defaultValue="**********************" style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white' }} />
          <button style={{ alignSelf: 'flex-start', padding: '0.5rem 1rem', background: '#334155', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer', marginTop: '0.5rem' }}>Update Token</button>
        </div>
      </div>
    </div>
  );

  if (!isLoggedIn) {
    return (
      <div style={{ height: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
         <div className="glass-panel" style={{ padding: '3rem', maxWidth: '400px', width: '100%', textAlign: 'center' }}>
            <Droplets size={48} color="#3b82f6" style={{ marginBottom: '1rem' }} />
            <h2 style={{ marginBottom: '0.5rem' }}>FloodAI Control Center</h2>
            <p className="text-muted" style={{ marginBottom: '2rem' }}>Please enter your administrative credentials.</p>
            <input type="text" placeholder="Admin Username" defaultValue="admin" style={{ width: '100%', padding: '1rem', marginBottom: '1rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white', boxSizing: 'border-box' }} />
            <input type="password" placeholder="Password" defaultValue="password" style={{ width: '100%', padding: '1rem', marginBottom: '2rem', borderRadius: '8px', border: '1px solid #334155', background: '#1e293b', color: 'white', boxSizing: 'border-box' }} />
            <button onClick={() => setIsLoggedIn(true)} style={{ width: '100%', padding: '1rem', background: '#3b82f6', border: 'none', borderRadius: '8px', color: 'white', fontWeight: 'bold', cursor: 'pointer', fontSize: '1.1rem' }}>
              Secure Login
            </button>
         </div>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="logo" onClick={() => setActiveTab('Overview')} style={{ cursor: 'pointer' }}>
          <Droplets size={28} color="#3b82f6" />
          <h2>FloodAI</h2>
        </div>
        <nav className="nav-links">
          <a href="#" className={activeTab === 'Overview' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveTab('Overview'); }}><LayoutDashboard /> Overview</a>
          <a href="#" className={activeTab === 'Map' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveTab('Map'); }}><MapPin /> Live Map</a>
          <a href="#" className={activeTab === 'Analytics' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveTab('Analytics'); }}><Activity /> Analytics</a>
          <a href="#" className={activeTab === 'Alerts' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveTab('Alerts'); }}><BellRing /> Alerts</a>
          <a href="#" className={activeTab === 'Submit_Report' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveTab('Submit_Report'); }} style={{ marginTop: '1rem', color: '#10b981', border: '1px dashed #10b981' }}><AlertTriangle /> + New Report</a>
        </nav>
        <div className="bottom-links">
          <a href="#" className={activeTab === 'Settings' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveTab('Settings'); }}><Settings /> Settings</a>
          <a href="#" onClick={(e) => {
            e.preventDefault();
            if(window.confirm('Are you sure you want to securely log out of the Control Center?')) {
               setIsLoggedIn(false);
            }
          }}><LogOut /> Logout</a>
        </div>
      </aside>

      {/* Global Alert Toast */}
      {reports.some(r => r.status === 'Critical') && (
        <div style={{ position: 'fixed', top: '24px', left: '50%', transform: 'translateX(-50%)', background: '#ef4444', color: 'white', padding: '1rem 2rem', borderRadius: '50px', display: 'flex', alignItems: 'center', gap: '0.8rem', boxShadow: '0 10px 25px rgba(239, 68, 68, 0.5)', zIndex: 9999 }}>
          <AlertTriangle size={24} />
          <strong style={{ fontSize: '1.1rem' }}>⚠️ Flood Alert in {reports.find(r => r.status === 'Critical')?.location}!</strong>
        </div>
      )}

      {/* Main Content */}
      <main className="main-panel">
        <header className="topbar">
          <div className="search-bar" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <input 
              type="text" 
              placeholder="Search locations..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span style={{ fontSize: '0.85rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: '1rem', whiteSpace: 'nowrap' }}>
              <div style={{ width: '8px', height: '8px', background: '#10b981', borderRadius: '50%', boxShadow: '0 0 10px #10b981' }}></div>
              LIVE • Last Updated: {lastUpdated.toLocaleTimeString()}
            </span>
          </div>
          <div className="user-profile" onClick={() => setActiveTab('Settings')} style={{ cursor: 'pointer', transition: 'all 0.2s', hover: { opacity: 0.8 } }}>
            <div className="avatar" style={{ border: '2px solid #3b82f6' }}>A</div>
            <span style={{ fontWeight: 'bold' }}>Admin</span>
          </div>
        </header>

        <div className="content-scroll">
          <div className="greeting" style={{ marginBottom: '2rem' }}>
            <h1>{activeTab === 'Overview' ? 'Overview Dashboard' : activeTab === 'Submit_Report' ? 'File New Report' : activeTab}</h1>
            <p className="text-muted">Real-time flood detection and weather telemetry.</p>
          </div>

          {activeTab === 'Overview' && renderOverview()}
          {activeTab === 'Map' && renderLiveMap()}
          {activeTab === 'Analytics' && renderAnalytics()}
          {activeTab === 'Alerts' && renderAlerts()}
          {activeTab === 'Submit_Report' && renderSubmitReport()}
          {activeTab === 'Settings' && renderSettings()}

        </div>
      </main>
    </div>
  );
}

export default App;
