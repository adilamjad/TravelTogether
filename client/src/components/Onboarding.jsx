import React, { useState } from 'react';

export default function Onboarding({ onComplete }) {
  const [name, setName] = useState('');
  const [geoState, setGeoState] = useState('idle'); // idle | checking | granted | denied

  const checkAndRequestGeo = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      setGeoState('denied');
      return;
    }

    setGeoState('checking');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoState('granted');
        onComplete(name.trim() || 'Traveler', position.coords);
      },
      (error) => {
        console.error('Geo error:', error);
        setGeoState('denied');
        alert('Please enable location access to use this app.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    checkAndRequestGeo();
  };

  return (
    <div className="onboarding-container">
      <div className="logo-large">🚗💨</div>
      <h2 className="welcome-title">TravelTogether</h2>
      <p className="welcome-subtitle">
        Travel in different vehicles but stay connected on the same map. See real-time distances to your friends.
      </p>

      <form onSubmit={handleSubmit} className="glass-panel" style={{ margin: 0 }}>
        <div className="input-group">
          <label className="input-label">Your Name / Vehicle Name</label>
          <input
            type="text"
            className="text-input"
            placeholder="e.g. Alice (Red SUV) or Bob"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={25}
            required
          />
        </div>

        <div className="permission-banner">
          <div className="permission-icon">📍</div>
          <div className="permission-text">
            <strong>GPS Required:</strong> This app requires real-time GPS coordinates to display your vehicle's marker on the map.
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={!name.trim() || geoState === 'checking'}
        >
          {geoState === 'checking' ? 'Enabling GPS...' : 'Enable GPS & Continue'}
        </button>
      </form>
    </div>
  );
}
