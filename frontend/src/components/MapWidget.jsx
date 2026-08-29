import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fix for default marker icon in leaflet with react
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// Component to recenter map when coordinates change
function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.lat && center.lon) {
      map.setView([center.lat, center.lon], zoom);
    }
  }, [center, map, zoom]);
  return null;
}

export default function MapWidget({ location, predictionLabel }) {
  // Default to Bangalore or a nice center if no location
  const center = {
    lat: location?.lat || 12.9716,
    lon: location?.lon || 77.5946
  };

  return (
    <div style={{ height: '300px', width: '100%', borderRadius: 'inherit', overflow: 'hidden' }}>
      <MapContainer
        center={[center.lat, center.lon]}
        zoom={10}
        style={{ height: '100%', width: '100%', zIndex: 0 }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ChangeView center={center} zoom={11} />
        {location && (
          <Marker position={[center.lat, center.lon]}>
            <Popup>
              <strong>{location.city}</strong><br />
              {predictionLabel && `Forecast: ${predictionLabel}`}
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
