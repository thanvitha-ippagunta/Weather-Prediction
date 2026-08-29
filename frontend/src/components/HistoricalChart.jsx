import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import { Clock } from 'lucide-react';

const API_BASE = 'http://localhost:5000';

export default function HistoricalChart({ lat, lon }) {
  const [data, setData] = useState([]);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!lat || !lon) return;
    let mounted = true;

    const fetchHistorical = async () => {
      setLoading(true);
      try {
         const res = await axios.get(`${API_BASE}/api/weather/historical?lat=${lat}&lon=${lon}&days=${days}`);
         if (mounted && res.data.historical) {
            setData(res.data.historical);
         }
      } catch (err) {
         console.error("Failed to fetch historical data", err);
      } finally {
         if (mounted) setLoading(false);
      }
    };
    fetchHistorical();

    return () => { mounted = false; };
  }, [lat, lon, days]);

  if (!lat || !lon) return null;

  return (
    <div className="glass-panel" style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <h3 style={{ fontSize: '1.2rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
          <Clock size={20} color="var(--accent-2)" /> Historical Analytics
        </h3>
        <div style={{ display: 'flex', gap: '5px', background: 'rgba(0,0,0,0.3)', padding: '5px', borderRadius: '12px' }}>
           <button 
             onClick={() => setDays(7)} 
             style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: days === 7 ? 'var(--accent-1)' : 'transparent', color: '#fff', cursor: 'pointer', transition: '0.3s' }}
           >
             7 Days
           </button>
           <button 
             onClick={() => setDays(30)} 
             style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: days === 30 ? 'var(--accent-1)' : 'transparent', color: '#fff', cursor: 'pointer', transition: '0.3s' }}
           >
             30 Days
           </button>
        </div>
      </div>

      {loading ? (
        <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
          Loading archive data...
        </div>
      ) : data.length > 0 ? (
        <div style={{ height: '300px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
              <XAxis dataKey="date" stroke="rgba(255,255,255,0.4)" tickFormatter={(str) => format(parseISO(str), days === 7 ? 'ccc' : 'MMM d')} tickMargin={10} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" stroke="rgba(255,255,255,0.4)" axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" stroke="rgba(255,255,255,0.4)" axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar yAxisId="right" dataKey="precipitation" name="Rain (mm)" fill="var(--accent-2)" opacity={0.6} radius={[4, 4, 0, 0]} />
              <Line yAxisId="left" type="monotone" dataKey="temp_max" name="Max Temp (°C)" stroke="#ef4444" strokeWidth={3} dot={false} />
              <Line yAxisId="left" type="monotone" dataKey="temp_min" name="Min Temp (°C)" stroke="#3b82f6" strokeWidth={3} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
          No historical data available.
        </div>
      )}
    </div>
  );
}
