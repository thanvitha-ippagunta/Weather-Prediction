import React, { useState } from 'react';
import axios from 'axios';
import { PlaneTakeoff, ShieldAlert, ArrowRight, Sun, Umbrella } from 'lucide-react';

const API_BASE = 'http://localhost:5000';

export default function TravelPlanner() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [travelData, setTravelData] = useState(null);
  const [error, setError] = useState('');

  const handlePlan = async (e) => {
    e.preventDefault();
    if (!from.trim() || !to.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
       // We fetch forecast for Destination to give travel advice
       const fRes = await axios.get(`${API_BASE}/api/weather/forecast?city=${encodeURIComponent(to)}`);
       const forecast = fRes.data.forecast;
       
       if (!forecast || forecast.length === 0) {
           setError('Could not retrieve destination forecast');
           return;
       }
       
       // Simple heuristic: Find best day (no rain, moderate temp) and risk days
       const bestDays = forecast.filter(d => d.prediction === 0 && d.temperature > 10 && d.temperature < 35);
       const riskDays = forecast.filter(d => d.prediction === 1 || d.wind_speed > 35);
       
       setTravelData({
           destination: fRes.data.city,
           origin: from,
           forecast: forecast,
           bestTime: bestDays.length > 0 ? bestDays[0] : null,
           risks: riskDays.length > 0 ? riskDays.slice(0, 2) : []
       });
       
    } catch (err) {
       console.error(err);
       setError('Failed to plan travel. Check destination name.');
    } finally {
       setLoading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ background: 'linear-gradient(145deg, rgba(30,41,59,0.5) 0%, rgba(15,23,42,0.8) 100%)' }}>
       <h3 style={{ margin: '0 0 20px 0', fontSize: '1.2rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <PlaneTakeoff size={22} color="#10b981" /> Smart Travel Planner
       </h3>
       
       <form onSubmit={handlePlan} style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <input 
            type="text" placeholder="From (e.g. Bangalore)" 
            value={from} onChange={e => setFrom(e.target.value)}
            style={{ flex: 1, minWidth: '150px', padding: '12px 15px', borderRadius: '10px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
          />
          <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }}>
             <ArrowRight size={18} />
          </div>
          <input 
            type="text" placeholder="To (e.g. Goa)" 
            value={to} onChange={e => setTo(e.target.value)}
            style={{ flex: 1, minWidth: '150px', padding: '12px 15px', borderRadius: '10px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
          />
          <button type="submit" disabled={loading} style={{ background: '#10b981', color: '#fff', border: 'none', padding: '12px 20px', borderRadius: '10px', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}>
            {loading ? 'Planning...' : 'Plan'}
          </button>
       </form>
       
       {error && <div style={{ color: '#ef4444', fontSize: '0.9rem', marginBottom: '15px' }}>{error}</div>}

       {travelData && (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
                 
                 {/* Best Time */}
                 <div style={{ flex: 1, minWidth: '200px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '15px', borderRadius: '14px' }}>
                    <div style={{ color: '#10b981', fontSize: '0.85rem', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px' }}>Best Time to Travel</div>
                    {travelData.bestTime ? (
                       <div>
                         <div style={{ fontSize: '1.2rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Sun size={18} color="#fcd34d" /> {new Date(travelData.bestTime.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric'})}
                         </div>
                         <div style={{ fontSize: '0.95rem', color: 'var(--text-muted)', marginTop: '5px' }}>
                            {travelData.destination} expects {travelData.bestTime.temperature}°C & clear skies.
                         </div>
                       </div>
                    ) : (
                       <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No optimal clear days found in the next 7 days.</div>
                    )}
                 </div>

                 {/* Risk Alerts */}
                 <div style={{ flex: 1, minWidth: '200px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '15px', borderRadius: '14px' }}>
                    <div style={{ color: '#ef4444', fontSize: '0.85rem', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <ShieldAlert size={16} /> Risk Alerts
                    </div>
                    {travelData.risks.length > 0 ? (
                       <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {travelData.risks.map((r, i) => (
                             <div key={i} style={{ fontSize: '0.9rem' }}>
                                <b>{new Date(r.date).toLocaleDateString(undefined, { weekday: 'short' })}:</b> {r.prediction === 1 ? 'Rain expected. ' : ''} {r.wind_speed > 35 ? `High winds (${r.wind_speed}km/h).` : ''}
                             </div>
                          ))}
                       </div>
                    ) : (
                       <div style={{ color: '#10b981', fontSize: '0.9rem' }}>All clear! No severe risks detected.</div>
                    )}
                 </div>

              </div>
          </div>
       )}
    </div>
  );
}
