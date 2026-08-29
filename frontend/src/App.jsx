import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, MapPin, Wind, Droplets, Cloud, Thermometer, Activity, ShieldAlert, Lightbulb, PlaneTakeoff, X } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, parseISO } from 'date-fns';
import MapWidget from './components/MapWidget';

import Chatbot from './components/Chatbot';
import HistoricalChart from './components/HistoricalChart';
import TravelPlanner from './components/TravelPlanner';
import XAIExplanation from './components/XAIExplanation';

const API_BASE = 'http://localhost:5000';

function App() {
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [weatherData, setWeatherData] = useState(null);
  const [forecastData, setForecastData] = useState([]);
  const [error, setError] = useState(null);
  const [showTravel, setShowTravel] = useState(false);

  useEffect(() => {
    if (weatherData && weatherData.real_weather) {
       document.body.className = `state-${weatherData.real_weather.state_class}`;
    } else {
       document.body.className = `state-clear`;
    }
  }, [weatherData]);

  const handleFetchAndPredict = async (currentEndpoint, forecastEndpoint) => {
    setLoading(true);
    setError(null);
    try {
      const [wRes, fRes] = await Promise.all([
        axios.get(`${API_BASE}${currentEndpoint}`),
        axios.get(`${API_BASE}${forecastEndpoint}`)
      ]);
      
      setWeatherData(wRes.data);
      setForecastData(fRes.data.forecast);

    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || err.message || 'An error occurred while fetching data');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!city.trim()) return;
    const cStr = encodeURIComponent(city);
    handleFetchAndPredict(`/api/weather/current?city=${cStr}`, `/api/weather/forecast?city=${cStr}`);
  };

  const handleLiveLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        handleFetchAndPredict(`/api/weather/current?lat=${latitude}&lon=${longitude}`, `/api/weather/forecast?lat=${latitude}&lon=${longitude}`);
      },
      (err) => {
        setError('Unable to retrieve location: ' + err.message);
        setLoading(false);
      }
    );
  };

  return (
    <div className="layout-container" style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px 20px 80px 20px', width: '100%' }}>
      {/* Sleek Top Navigation */}
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', gap: '20px', background: 'rgba(0,0,0,0.2)', padding: '15px 30px', borderRadius: '20px', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.05)' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 900, margin: 0, background: 'linear-gradient(to right, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Nexus Weather AI
        </h1>
        
        <div style={{ display: 'flex', gap: '15px', flex: 1, maxWidth: '600px' }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', flex: 1 }}>
              <input
                type="text"
                placeholder="Search city e.g. Antarctica, Bangalore"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                style={{
                  flex: 1, padding: '12px 20px', borderRadius: '30px', minWidth: 0,
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                  color: '#fff', fontSize: '1rem', outline: 'none'
                }}
              />
              <button type="submit" disabled={loading} style={{ background: 'var(--accent-1)', color: '#fff', border: 'none', borderRadius: '30px', padding: '0 20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {loading ? <div className="spinner"></div> : <Search size={18} />} Predictive Search
              </button>
            </form>
            <button onClick={handleLiveLocation} disabled={loading} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', borderRadius: '50%', width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} title="Use My Location">
               <MapPin size={20} />
            </button>
        </div>

        <button onClick={() => setShowTravel(true)} style={{ background: '#10b981', color: '#fff', border: 'none', borderRadius: '30px', padding: '10px 20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold' }}>
           <PlaneTakeoff size={18} /> Plan Travel
        </button>
      </header>

      {error && (
        <div style={{ background: '#ef4444', color: '#fff', padding: '15px 20px', borderRadius: 'var(--radius-lg)', marginBottom: '30px', textAlign: 'center' }}>
          {error}
        </div>
      )}

      {/* Global Alerts Ribbon */}
      {weatherData && weatherData.ai_insights?.alerts?.length > 0 && (
         <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', marginBottom: '30px', justifyContent: 'center' }}>
            {weatherData.ai_insights.alerts.map((alert, i) => (
              <div key={i} style={{ 
                background: alert.toLowerCase().includes('flood') ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)', 
                border: alert.toLowerCase().includes('flood') ? '1px solid #f59e0b' : '1px solid #ef4444', 
                color: alert.toLowerCase().includes('flood') ? '#fcd34d' : '#fca5a5', 
                padding: '10px 20px', borderRadius: '30px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 'bold', fontSize: '1rem',
                boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
              }}>
                <ShieldAlert size={20} /> {alert}
              </div>
            ))}
         </div>
      )}

      {!weatherData ? (
         <div style={{ textAlign: 'center', opacity: 0.6, marginTop: '10vh' }}>
           <Cloud size={80} style={{ margin: '0 auto 20px', color: 'var(--text-muted)' }} />
           <h2 style={{ fontSize: '2rem', fontWeight: 300 }}>Awaiting Neural Input</h2>
           <p style={{ marginTop: '10px', fontSize: '1.2rem' }}>Enter a location to initiate real-time telemetry and ML processing.</p>
         </div>
      ) : (
         <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
           
           {/* MAIN CENTRAL DISPLAY */}
           <div style={{ display: 'flex', flexWrap: 'wrap', gap: '30px' }}>
              <div className="glass-panel" style={{ flex: '2', minWidth: '350px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '50px 20px', position: 'relative', overflow: 'hidden' }}>
                 <div style={{ position: 'absolute', top: '25px', left: '25px', background: 'rgba(0,0,0,0.4)', padding: '8px 20px', borderRadius: '30px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MapPin size={18} color="var(--accent-2)" /> <b>{weatherData.city}</b> {weatherData.country ? `, ${weatherData.country}` : ''}
                 </div>

                 <div style={{ fontSize: '6rem', textShadow: '0 10px 40px rgba(0,0,0,0.3)', marginBottom: '10px', lineHeight: 1 }}>
                    {weatherData.real_weather?.icon}
                 </div>
                 <h2 style={{ fontSize: '3.5rem', fontWeight: 900, margin: 0 }}>
                    {weatherData.real_weather?.description}
                 </h2>
                 <div style={{ fontSize: '1.5rem', color: 'var(--text-muted)', marginTop: '5px' }}>
                    {weatherData.temperature}°C
                 </div>
                 
                 {/* ML Supplement Indicator */}
                 <div style={{ marginTop: '30px', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.3)', padding: '12px 25px', borderRadius: '30px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: '#a78bfa', fontWeight: 'bold' }}>AI Precipitation Probability:</span> 
                    <span style={{ fontSize: '1.2rem', fontWeight: 900, color: '#fff' }}>{weatherData.ml_prediction?.rain_probability}%</span>
                 </div>
              </div>

              {/* MAP WIDGET & RECOMMENDATION */}
              <div style={{ flex: '1', minWidth: '300px', display: 'flex', flexDirection: 'column', gap: '30px' }}>
                 <div className="glass-panel" style={{ background: 'rgba(56, 189, 248, 0.05)', borderColor: 'var(--accent-1)', flex: 1, padding: '30px' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--accent-1)', margin: '0 0 15px 0', fontSize: '1.2rem' }}>
                      <Lightbulb size={24} /> AI Recommendation
                    </h3>
                    <p style={{ lineHeight: '1.8', fontSize: '1.15rem', margin: 0 }}>
                      {weatherData.ai_insights.suggestion}
                    </p>
                 </div>
                 
                 <div className="glass-panel" style={{ padding: '0', overflow: 'hidden', height: '200px' }}>
                    <MapWidget location={{ lat: weatherData.lat, lon: weatherData.lon, city: weatherData.city }} predictionLabel={weatherData.real_weather?.description} />
                 </div>
              </div>
           </div>

           {weatherData.ai_insights && <XAIExplanation insight={weatherData.ai_insights} />}

           <div className="glass-panel" style={{ padding: '30px' }}>
              <h3 style={{ margin: '0 0 25px 0', fontSize: '1.1rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '1px' }}>Real-Time Telemetry</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                <FeatureItem icon={<Thermometer size={28}/>} label="Temperature" value={`${weatherData.temperature}°C`} />
                <FeatureItem icon={<Droplets size={28}/>} label="Humidity" value={`${weatherData.humidity}%`} />
                <FeatureItem icon={<Activity size={28}/>} label="Pressure" value={`${weatherData.pressure} hPa`} />
                <FeatureItem icon={<Wind size={28}/>} label="Wind Speed" value={`${weatherData.wind_speed} km/h`} />
              </div>
           </div>

           {/* FORECAST */}
           {forecastData.length > 0 && (
             <div className="glass-panel" style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: '25px' }}>
               <h3 style={{ fontSize: '1.2rem', color: 'var(--text-main)', margin: 0 }}>7-Day Inference Chart</h3>
               <div style={{ height: '260px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={forecastData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--accent-1)" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="var(--accent-1)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="date" stroke="rgba(255,255,255,0.4)" tickFormatter={(str) => format(parseISO(str), 'ccc')} tickMargin={10} axisLine={false} tickLine={false} />
                      <YAxis stroke="rgba(255,255,255,0.4)" axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ background: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
                      <Area type="monotone" dataKey="temperature" name="Avg Temp (°C)" stroke="var(--accent-1)" strokeWidth={3} fillOpacity={1} fill="url(#colorTemp)" />
                    </AreaChart>
                  </ResponsiveContainer>
               </div>

               <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '15px' }}>
                 {forecastData.map((day, ix) => (
                   <div key={ix} style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '20px 15px', textAlign: 'center', transition: '0.3s' }}>
                     <div style={{ fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
                       {format(parseISO(day.date), 'EEE')}
                     </div>
                     <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>
                       {day.real_weather?.icon}
                     </div>
                     <div style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: '5px' }}>{day.temperature}°C</div>
                     <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                       {day.real_weather?.description}
                     </div>
                   </div>
                 ))}
               </div>
             </div>
           )}

           <HistoricalChart lat={weatherData.lat} lon={weatherData.lon} />

         </div>
      )}

      {/* TRAVEL PLANNER MODAL */}
      {showTravel && (
         <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)' }}>
            <div style={{ width: '90%', maxWidth: '800px', background: 'rgba(15, 23, 42, 0.95)', border: '1px solid var(--glass-border)', borderRadius: '24px', padding: '30px', position: 'relative', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
               <button onClick={() => setShowTravel(false)} style={{ position: 'absolute', top: '20px', right: '20px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  <X size={24} />
               </button>
               <TravelPlanner />
            </div>
         </div>
      )}

      {/* Bot placed at bottom right */}
      <Chatbot weatherContext={weatherData ? { ...weatherData.ml_prediction, temperature: weatherData.temperature, real_weather: weatherData.real_weather, wind_speed: weatherData.wind_speed } : null} />
      
    </div>
  );
}

function FeatureItem({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '15px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', padding: '20px', borderRadius: '20px' }}>
      <div style={{ color: 'var(--accent-1)', padding: '10px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: '12px' }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>{label}</div>
        <div style={{ fontSize: '1.4rem', fontWeight: 'bold' }}>{value}</div>
      </div>
    </div>
  );
}

export default App;
