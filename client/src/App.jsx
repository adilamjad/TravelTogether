import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Onboarding from './components/Onboarding';
import TripCreator from './components/TripCreator';
import TripView from './components/TripView';

// Determine the socket backend server URL
const SOCKET_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:3001'
  : window.location.origin;

export default function App() {
  const [view, setView] = useState('onboarding'); // onboarding | creator | trip
  const [userName, setUserName] = useState('');
  const [userCoords, setUserCoords] = useState(null); // { latitude, longitude }
  
  const [socket, setSocket] = useState(null);
  const [socketId, setSocketId] = useState('');
  const [activeTrip, setActiveTrip] = useState(null);
  
  const geoWatchIdRef = useRef(null);
  const socketRef = useRef(null);

  // Initialize Socket.io connection
  useEffect(() => {
    const socketConnection = io(SOCKET_URL);
    socketRef.current = socketConnection;
    setSocket(socketConnection);

    socketConnection.on('connect', () => {
      setSocketId(socketConnection.id);
      console.log('Connected to socket server:', socketConnection.id);
    });

    socketConnection.on('trip-update', (updatedTrip) => {
      setActiveTrip(updatedTrip);
    });

    socketConnection.on('trip-ended', (data) => {
      alert(data.message || 'The trip has ended.');
      cleanupTripState();
    });

    return () => {
      if (socketConnection) {
        socketConnection.disconnect();
      }
    };
  }, []);

  // Cleanup helper to exit any active tracking and reset back to creator dashboard
  const cleanupTripState = () => {
    if (geoWatchIdRef.current !== null) {
      navigator.geolocation.clearWatch(geoWatchIdRef.current);
      geoWatchIdRef.current = null;
    }
    setActiveTrip(null);
    setView('creator');
    // Clear URL parameters
    window.history.pushState({}, document.title, window.location.pathname);
  };

  // 1. Onboarding Completed: Setup User & check for URL invite link
  const handleOnboardingComplete = (name, coords) => {
    setUserName(name);
    setUserCoords(coords);

    // Check if there is an active trip invitation in the URL query parameters
    const params = new URLSearchParams(window.location.search);
    const inviteTripId = params.get('trip');

    if (inviteTripId && socketRef.current) {
      // Auto-join the trip from invite link
      socketRef.current.emit(
        'join-trip',
        { tripId: inviteTripId.toUpperCase(), participantName: name },
        (response) => {
          if (response.success) {
            setActiveTrip(response.trip);
            setView('trip');
            startLocationTracking(inviteTripId.toUpperCase());
          } else {
            alert(response.message || 'Could not join trip.');
            setView('creator');
          }
        }
      );
    } else {
      setView('creator');
    }
  };

  // 2. Start watchPosition to update location in real-time
  const startLocationTracking = (tripId) => {
    if (geoWatchIdRef.current !== null) {
      navigator.geolocation.clearWatch(geoWatchIdRef.current);
    }

    if (navigator.geolocation) {
      geoWatchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserCoords({ latitude, longitude });
          if (socketRef.current) {
            socketRef.current.emit('update-location', {
              tripId,
              lat: latitude,
              lng: longitude
            });
          }
        },
        (error) => {
          console.error('Error tracking location:', error);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    }
  };

  // 3. Create a new trip
  const handleCreateTrip = (destination) => {
    if (!socket) return;
    socket.emit('create-trip', { destination, creatorName: userName }, (response) => {
      if (response.success) {
        setActiveTrip(response.trip);
        setView('trip');
        // Update URL to include the trip code so the creator can copy/paste it directly too
        window.history.pushState({}, '', `?trip=${response.tripId}`);
        startLocationTracking(response.tripId);
      } else {
        alert('Failed to create trip.');
      }
    });
  };

  // 4. Manually join a trip using a trip code
  const handleJoinTrip = (tripId) => {
    if (!socket) return;
    socket.emit('join-trip', { tripId, participantName: userName }, (response) => {
      if (response.success) {
        setActiveTrip(response.trip);
        setView('trip');
        window.history.pushState({}, '', `?trip=${tripId}`);
        startLocationTracking(tripId);
      } else {
        alert(response.message || 'Failed to join trip.');
      }
    });
  };

  // 5. Leave an active trip
  const handleLeaveTrip = () => {
    cleanupTripState();
  };

  // 6. Creator ends the trip
  const handleEndTrip = () => {
    if (!socket || !activeTrip) return;
    socket.emit('end-trip', { tripId: activeTrip.tripId }, (response) => {
      if (response.success) {
        cleanupTripState();
      } else {
        alert(response.message || 'Failed to end trip.');
      }
    });
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {view === 'onboarding' && (
        <Onboarding onComplete={handleOnboardingComplete} />
      )}
      
      {view === 'creator' && (
        <TripCreator
          onCreateTrip={handleCreateTrip}
          onJoinTrip={handleJoinTrip}
          initialCoords={userCoords}
        />
      )}

      {view === 'trip' && activeTrip && (
        <TripView
          trip={activeTrip}
          selfId={socketId}
          onLeaveTrip={handleLeaveTrip}
          onEndTrip={handleEndTrip}
        />
      )}
    </div>
  );
}
