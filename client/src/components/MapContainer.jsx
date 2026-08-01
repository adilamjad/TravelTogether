import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function MapContainer({ participants, destination, selfId }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());

  useEffect(() => {
    // Initialize Map
    if (!mapRef.current) {
      const initialLat = destination?.lat || 37.7749;
      const initialLng = destination?.lng || -122.4194;

      const map = L.map('leaflet-map', {
        zoomControl: false // Position zoom control elsewhere if desired
      }).setView([initialLat, initialLng], 12);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      L.control.zoom({
        position: 'topright'
      }).addTo(map);

      mapRef.current = map;
    }

    const map = mapRef.current;

    // 1. Draw/Update Destination Marker
    if (destination && destination.lat && destination.lng) {
      const destId = 'destination';
      let destMarker = markersRef.current.get(destId);

      if (!destMarker) {
        destMarker = L.marker([destination.lat, destination.lng], {
          icon: L.divIcon({
            html: `<div class="map-marker-pin destination"><span>🏁</span></div>`,
            className: 'custom-div-icon',
            iconSize: [30, 42],
            iconAnchor: [15, 42]
          })
        }).addTo(map);
        
        destMarker.bindPopup(`<b>Destination:</b> ${destination.name}`);
        markersRef.current.set(destId, destMarker);
      } else {
        destMarker.setLatLng([destination.lat, destination.lng]);
      }
    }

    // 2. Draw/Update Participants
    const currentParticipantIds = new Set();

    Object.values(participants).forEach((p) => {
      if (!p.lat || !p.lng) return; // Skip participants without coordinates yet

      currentParticipantIds.add(p.id);
      const isSelf = p.id === selfId;
      let marker = markersRef.current.get(p.id);

      // Create initials/name display inside pin
      const initials = p.name ? p.name.substring(0, 2).toUpperCase() : '🚗';

      if (!marker) {
        marker = L.marker([p.lat, p.lng], {
          icon: L.divIcon({
            html: `<div class="map-marker-pin ${isSelf ? 'self' : ''}"><span>${initials}</span></div>`,
            className: 'custom-div-icon',
            iconSize: [30, 42],
            iconAnchor: [15, 42]
          })
        }).addTo(map);

        marker.bindPopup(`<b>${p.name}</b> ${isSelf ? '(You)' : ''}`);
        markersRef.current.set(p.id, marker);
      } else {
        marker.setLatLng([p.lat, p.lng]);
      }
    });

    // 3. Remove markers for participants who left
    for (const [id, marker] of markersRef.current.entries()) {
      if (id !== 'destination' && !currentParticipantIds.has(id)) {
        map.removeLayer(marker);
        markersRef.current.delete(id);
      }
    }

    // 4. Fit map bounds to show everything
    const allLatLngs = [];
    if (destination && destination.lat && destination.lng) {
      allLatLngs.push([destination.lat, destination.lng]);
    }
    Object.values(participants).forEach((p) => {
      if (p.lat && p.lng) {
        allLatLngs.push([p.lat, p.lng]);
      }
    });

    if (allLatLngs.length > 0 && map) {
      const bounds = L.latLngBounds(allLatLngs);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }

  }, [participants, destination, selfId]);

  return (
    <div className="map-wrapper">
      <div id="leaflet-map" ref={mapContainerRef}></div>
    </div>
  );
}
