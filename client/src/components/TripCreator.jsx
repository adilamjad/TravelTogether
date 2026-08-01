import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';

export default function TripCreator({ onCreateTrip, onJoinTrip, initialCoords }) {
  const [destinationName, setDestinationName] = useState('');
  const [destCoords, setDestCoords] = useState(initialCoords || { latitude: 37.7749, longitude: -122.4194 });
  const [joinTripId, setJoinTripId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const mapRef = useRef(null);
  const markerRef = useRef(null);

  // Initialize interactive mini-map for destination selection
  useEffect(() => {
    const lat = destCoords.latitude;
    const lng = destCoords.longitude;

    if (!mapRef.current) {
      // Create Leaflet map
      const map = L.map('dest-selector-map').setView([lat, lng], 13);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      // Create a marker that represents the destination
      const marker = L.marker([lat, lng], {
        draggable: true,
        icon: L.divIcon({
          html: `<div class="map-marker-pin destination"><span>📍</span></div>`,
          className: 'custom-div-icon',
          iconSize: [30, 42],
          iconAnchor: [15, 42]
        })
      }).addTo(map);

      // Listen for marker dragend to update coordinates
      marker.on('dragend', () => {
        const position = marker.getLatLng();
        setDestCoords({ latitude: position.lat, longitude: position.lng });
      });

      // Listen for map clicks to move the marker
      map.on('click', (e) => {
        marker.setLatLng(e.latlng);
        setDestCoords({ latitude: e.latlng.lat, longitude: e.latlng.lng });
      });

      mapRef.current = map;
      markerRef.current = marker;
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!destinationName.trim()) {
      setErrorMsg('Please enter a destination name');
      return;
    }
    onCreateTrip({
      name: destinationName.trim(),
      lat: destCoords.latitude,
      lng: destCoords.longitude
    });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!joinTripId.trim()) return;
    onJoinTrip(joinTripId.trim().toUpperCase());
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
      <header className="app-header">
        <h1 className="app-title">🚗 TravelTogether</h1>
      </header>

      <div style={{ padding: '8px 4px' }}>
        {/* Create Form */}
        <form onSubmit={handleCreate} className="glass-panel" style={{ marginBottom: '12px' }}>
          <h3 style={{ marginBottom: '16px', fontWeight: 600 }}>Create New Trip</h3>

          <div className="input-group">
            <label className="input-label">Destination Name</label>
            <input
              type="text"
              className="text-input"
              placeholder="e.g. Grandma's House or Malibu Beach"
              value={destinationName}
              onChange={(e) => setDestinationName(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label">Destination Coordinates (Tap map to select)</label>
            <div id="dest-selector-map" className="destination-selector-map"></div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Lat: {destCoords.latitude.toFixed(5)}, Lng: {destCoords.longitude.toFixed(5)}
            </span>
          </div>

          {errorMsg && <p style={{ color: 'var(--color-danger)', fontSize: '0.9rem', marginBottom: '12px' }}>{errorMsg}</p>}

          <button type="submit" className="btn btn-primary">
            🚀 Create & Start Trip
          </button>
        </form>

        {/* Join Form */}
        <form onSubmit={handleJoin} className="glass-panel" style={{ marginTop: 0 }}>
          <h3 style={{ marginBottom: '16px', fontWeight: 600 }}>Join Existing Trip</h3>

          <div className="input-group">
            <label className="input-label">Enter 6-Character Trip Code</label>
            <input
              type="text"
              className="text-input"
              placeholder="e.g. AZ9X2F"
              value={joinTripId}
              onChange={(e) => setJoinTripId(e.target.value)}
              maxLength={6}
              style={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 'bold', textAlign: 'center' }}
              required
            />
          </div>

          <button type="submit" className="btn btn-secondary">
            🤝 Join Trip
          </button>
        </form>
      </div>
    </div>
  );
}
