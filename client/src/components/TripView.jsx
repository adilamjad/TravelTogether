import React, { useState } from 'react';
import MapContainer from './MapContainer';
import { calculateDistance, formatDistance } from '../utils/geo';

export default function TripView({ trip, selfId, onLeaveTrip, onEndTrip }) {
  const [copied, setCopied] = useState(false);

  const destination = trip.destination;
  const participants = trip.participants || {};
  const self = participants[selfId];

  // Generate shareable link
  const shareUrl = `${window.location.origin}${window.location.pathname}?trip=${trip.tripId}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const shareWhatsApp = () => {
    const text = `Join my travel group on TravelTogether! Destination: ${destination.name}. Click here to join: ${shareUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const isCreator = trip.creatorId === selfId;

  // Process participants to calculate distances
  const participantList = Object.values(participants).map((p) => {
    // Distance to destination
    const distToDest = (p.lat && p.lng && destination.lat && destination.lng)
      ? calculateDistance(p.lat, p.lng, destination.lat, destination.lng)
      : null;

    // Distance to current user (self)
    const distToSelf = (p.lat && p.lng && self?.lat && self?.lng && p.id !== selfId)
      ? calculateDistance(p.lat, p.lng, self.lat, self.lng)
      : null;

    const hasArrived = distToDest !== null && distToDest < 0.03; // within 30 meters

    return {
      ...p,
      distToDest,
      distToSelf,
      hasArrived
    };
  });

  return (
    <div className="map-layout">
      {/* Top Header */}
      <header className="app-header">
        <div>
          <div className="app-title">📍 {destination.name}</div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Code: <strong style={{ color: 'var(--text-primary)' }}>{trip.tripId}</strong>
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {isCreator ? (
            <button className="btn btn-danger" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={onEndTrip}>
              End Trip
            </button>
          ) : (
            <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={onLeaveTrip}>
              Leave
            </button>
          )}
        </div>
      </header>

      {/* Share Actions Container */}
      <div className="glass-panel" style={{ margin: '8px 16px', padding: '12px' }}>
        <div className="share-title">📢 Share this link with other vehicles:</div>
        <div className="share-row" style={{ marginTop: '8px' }}>
          <button className="btn btn-secondary" style={{ flex: 1, padding: '8px 12px', fontSize: '0.85rem' }} onClick={copyToClipboard}>
            {copied ? '✓ Copied' : '🔗 Copy Link'}
          </button>
          <button className="btn btn-primary" style={{ flex: 1, padding: '8px 12px', fontSize: '0.85rem', background: '#25D366', boxShadow: 'none' }} onClick={shareWhatsApp}>
            💬 WhatsApp
          </button>
        </div>
      </div>

      {/* The Live Map */}
      <MapContainer participants={participants} destination={destination} selfId={selfId} />

      {/* Travelers Drawer */}
      <div className="bottom-sheet">
        <div className="sheet-handle"></div>
        <h4 style={{ marginBottom: '12px', fontWeight: 600 }}>Travelers ({participantList.length})</h4>

        <div className="travelers-list">
          {participantList.map((p) => {
            const isMe = p.id === selfId;
            return (
              <div key={p.id} className="traveler-row">
                <div className="traveler-info">
                  <div className={`avatar ${isMe ? 'self' : ''}`}>
                    {p.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="traveler-details">
                    <h4>
                      {p.name} {isMe && <span style={{ color: 'var(--color-success)', fontWeight: 'normal' }}>(You)</span>}
                    </h4>
                    {p.hasArrived ? (
                      <span className="badge">Arrived 🏁</span>
                    ) : (
                      <span>To destination: {formatDistance(p.distToDest)}</span>
                    )}
                  </div>
                </div>

                {!isMe && (
                  <div className="traveler-distance">
                    <div className="distance-value">{formatDistance(p.distToSelf)}</div>
                    <div className="distance-label">from you</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
