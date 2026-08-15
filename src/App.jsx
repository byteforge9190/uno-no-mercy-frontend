import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { io } from "socket.io-client";
import UnoLobby from "./UnoLobby";
import UnoGame from "./UnoGame";

// Connect to your Node.js backend!
const socket = io("https://uno-backend-i6qc.onrender.com");

function App() {
  // 🟢 1. Read from sessionStorage on initial load
  const [roomData, setRoomData] = useState(() => {
    const saved = sessionStorage.getItem("uno_roomData");
    return saved ? JSON.parse(saved) : null;
  });

  const [playerInfo, setPlayerInfo] = useState(() => {
    const saved = sessionStorage.getItem("uno_playerInfo");
    return saved ? JSON.parse(saved) : null;
  });

  // 🟢 2. Keep sessionStorage in sync whenever state changes
  useEffect(() => {
    if (roomData)
      sessionStorage.setItem("uno_roomData", JSON.stringify(roomData));
    else sessionStorage.removeItem("uno_roomData");
  }, [roomData]);

  useEffect(() => {
    if (playerInfo)
      sessionStorage.setItem("uno_playerInfo", JSON.stringify(playerInfo));
    else sessionStorage.removeItem("uno_playerInfo");
  }, [playerInfo]);

  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={
            <UnoLobby
              socket={socket}
              setRoomData={setRoomData}
              setPlayerInfo={setPlayerInfo}
            />
          }
        />
        <Route
          path="/game/:roomId"
          element={
            roomData ? (
              <UnoGame
                socket={socket}
                roomData={roomData}
                playerInfo={playerInfo}
              />
            ) : (
              <Navigate to="/" replace /> // Boot them to lobby if they lack room data
            )
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
