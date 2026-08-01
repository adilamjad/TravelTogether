import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // Allow all origins for testing/simplicity
    methods: ['GET', 'POST']
  }
});

// In-memory store for active trips
// Structure:
// {
//   [tripId]: {
//     tripId: string,
//     creatorId: string,
//     destination: { lat: number, lng: number, name: string },
//     status: 'active' | 'ended',
//     participants: {
//       [socketId]: { id: string, name: string, lat: number, lng: number, lastUpdated: number }
//     }
//   }
// }
const trips = new Map();

// Helper to generate a short, friendly trip ID
function generateTripId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // 1. Create Trip
  socket.on('create-trip', ({ destination, creatorName }, callback) => {
    const tripId = generateTripId();
    const newTrip = {
      tripId,
      creatorId: socket.id,
      destination,
      status: 'active',
      participants: {
        [socket.id]: {
          id: socket.id,
          name: creatorName || 'Creator',
          lat: null,
          lng: null,
          lastUpdated: Date.now()
        }
      }
    };

    trips.set(tripId, newTrip);
    socket.join(tripId);

    console.log(`Trip created: ${tripId} by ${creatorName}`);
    if (callback) {
      callback({ success: true, tripId, trip: newTrip });
    }
  });

  // 2. Join Trip
  socket.on('join-trip', ({ tripId, participantName }, callback) => {
    const trip = trips.get(tripId);
    if (!trip) {
      if (callback) callback({ success: false, message: 'Trip not found or has ended.' });
      return;
    }

    if (trip.status === 'ended') {
      if (callback) callback({ success: false, message: 'This trip has already ended.' });
      return;
    }

    // Add participant
    trip.participants[socket.id] = {
      id: socket.id,
      name: participantName || `Traveler-${socket.id.substring(0, 4)}`,
      lat: null,
      lng: null,
      lastUpdated: Date.now()
    };

    socket.join(tripId);
    console.log(`${participantName} joined trip: ${tripId}`);

    // Broadcast updated trip details to everyone in the room
    io.to(tripId).emit('trip-update', trip);

    if (callback) {
      callback({ success: true, trip });
    }
  });

  // 3. Update Location
  socket.on('update-location', ({ tripId, lat, lng }) => {
    const trip = trips.get(tripId);
    if (!trip || trip.status === 'ended') return;

    const participant = trip.participants[socket.id];
    if (participant) {
      participant.lat = lat;
      participant.lng = lng;
      participant.lastUpdated = Date.now();

      // Check if all active participants have reached the destination.
      // "Reached" threshold: let's say within 20 meters of the destination.
      // (For this simple logic, we can also let the creator end the trip, but let's implement automatic end detection too)
      
      io.to(tripId).emit('trip-update', trip);
    }
  });

  // 4. End Trip (Creator only)
  socket.on('end-trip', ({ tripId }, callback) => {
    const trip = trips.get(tripId);
    if (!trip) {
      if (callback) callback({ success: false, message: 'Trip not found.' });
      return;
    }

    if (trip.creatorId !== socket.id) {
      if (callback) callback({ success: false, message: 'Only the creator can end the trip.' });
      return;
    }

    trip.status = 'ended';
    io.to(tripId).emit('trip-ended', { message: 'The trip has been ended by the creator.' });
    
    // Clean up rooms
    io.in(tripId).socketsLeave(tripId);
    trips.delete(tripId);

    console.log(`Trip ${tripId} ended by creator.`);
    if (callback) callback({ success: true });
  });

  // 5. Disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    
    // Find all trips the user was in and remove them
    for (const [tripId, trip] of trips.entries()) {
      if (trip.participants[socket.id]) {
        // If the creator disconnected, we could either transfer ownership or end the trip.
        // Let's just remove them, or if they were the last participant, delete the trip.
        delete trip.participants[socket.id];
        
        const remainingCount = Object.keys(trip.participants).length;
        if (remainingCount === 0) {
          trips.delete(tripId);
          console.log(`Empty trip ${tripId} removed.`);
        } else {
          // If the creator leaves, assign ownership to another participant to keep the trip alive
          if (trip.creatorId === socket.id) {
            const nextCreatorId = Object.keys(trip.participants)[0];
            trip.creatorId = nextCreatorId;
            console.log(`Trip ${tripId} creator disconnected. Ownership transferred to ${nextCreatorId}`);
          }
          io.to(tripId).emit('trip-update', trip);
        }
      }
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
