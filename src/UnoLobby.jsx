import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

const UnoLobby = ({ socket, setRoomData, setPlayerInfo }) => {
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [players, setPlayers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [error, setError] = useState("");
  const [hostRoomCode, setHostRoomCode] = useState("");
  const [mode, setMode] = useState("select"); // 🟢 NEW STATE: 'select', 'host', or 'join'
  const navigate = useNavigate();

  useEffect(() => {
    socket.on("roomCreated", (room) => {
      console.log("✅ Room successfully created!", room);
      setRoomCode(room.code);
      setPlayers(room.players);
      setMaxPlayers(room.maxPlayers);
      setIsHost(true);
      setError("");
    });

    socket.on("playerJoined", (room) => {
      console.log("👋 Someone joined the room!", room);
      setRoomCode(room.code);
      setPlayers(room.players);
      setMaxPlayers(room.maxPlayers);
      setError("");
    });

    socket.on("gameStarted", (room) => {
      console.log("🚀 Server says start game!", room);
      setRoomData(room);
      navigate(`/game/${room.code}`);
    });

    socket.on("error", (err) => {
      console.error("❌ Server Error:", err.message);
      setError(err.message);
    });

    return () => {
      socket.off("roomCreated");
      socket.off("playerJoined");
      socket.off("gameStarted");
      socket.off("error");
    };
  }, [socket, navigate, setRoomData]);

  const handleCreateRoom = () => {
    if (!playerName) return setError("Please enter your alias first!");
    if (!hostRoomCode) return setError("Please specify a room code to host!");
    if (hostRoomCode.length > 8)
      return setError("Room code must be 8 characters or less!");

    setPlayerInfo({ name: playerName, id: socket.id });
    socket.emit("createRoom", {
      playerName,
      maxPlayers,
      roomCode: hostRoomCode.toUpperCase().trim(),
    });
  };

  const handleJoinRoom = () => {
    if (!playerName) return setError("Please enter your alias first!");
    if (!joinCode) return setError("Please enter the room's access code!");
    setPlayerInfo({ name: playerName, id: socket.id });
    socket.emit("joinRoom", {
      playerName,
      roomCode: joinCode.toUpperCase().trim(),
    });
  };

  const handleStartGame = () => {
    socket.emit("startGame", roomCode);
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center relative overflow-hidden font-sans text-white p-4">
      {/* AMBIENT RADIAL GLOWS */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-red-600/15 rounded-full blur-[120px] pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-cyan-600/15 rounded-full blur-[120px] pointer-events-none animate-pulse delay-700"></div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative z-10"
      >
        {/* LOGO HERO BANNER */}
        <div className="text-center mb-8">
          <h1 className="text-6xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-red-500 via-yellow-500 to-red-600 drop-shadow-[0_4px_12px_rgba(239,68,68,0.3)] select-none">
            NO MERCY
          </h1>
          <p className="text-neutral-400 font-bold tracking-widest uppercase text-xs mt-1">
            Realtime Multiplayer Engine
          </p>
        </div>

        {/* Global Error Banner */}
        {error && !roomCode && (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-red-950/40 border border-red-500/30 text-red-400 text-xs font-bold px-4 py-3 rounded-xl text-center mb-4"
          >
            ⚠️ {error}
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {!roomCode ? (
            /* ===================================================
               STATE 1: ROOM SELECTION & FORMS 
               =================================================== */
            <>
              {mode === "select" && (
                /* --- A: MAIN ROUTING GATEWAY --- */
                <motion.div
                  key="select-screen"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  <button
                    onClick={() => {
                      setMode("host");
                      setError("");
                    }}
                    className="w-full bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-black py-5 rounded-2xl transition-all shadow-lg shadow-red-950/50 active:scale-[0.98] uppercase tracking-wider text-sm border border-red-500/20"
                  >
                    Host A Match
                  </button>
                  <button
                    onClick={() => {
                      setMode("join");
                      setError("");
                    }}
                    className="w-full bg-gradient-to-r from-cyan-700 to-cyan-600 hover:from-cyan-600 hover:to-cyan-500 text-white font-black py-5 rounded-2xl transition-all shadow-lg shadow-cyan-950/50 active:scale-[0.98] uppercase tracking-wider text-sm border border-cyan-500/20"
                  >
                    Join A Table
                  </button>
                </motion.div>
              )}

              {mode === "host" && (
                /* --- B: DEDICATED HOSTING FORM --- */
                <motion.div
                  key="host-screen"
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  className="space-y-5"
                >
                  <div>
                    <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2 block ml-1">
                      Host Identity
                    </label>
                    <input
                      type="text"
                      placeholder="Enter your alias..."
                      maxLength={12}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="w-full bg-neutral-950/60 border border-neutral-800 rounded-xl p-4 text-white font-bold placeholder-neutral-600 focus:outline-none focus:border-red-500 transition-all shadow-inner"
                    />
                  </div>

                  <div className="bg-neutral-950/50 p-5 rounded-2xl border border-neutral-800/80 space-y-4">
                    <div className="grid grid-cols-2 gap-3 items-end">
                      <div>
                        <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2 block ml-1">
                          Create Room Code
                        </span>
                        <input
                          type="text"
                          placeholder="MYROOM1"
                          maxLength={8}
                          value={hostRoomCode}
                          onChange={(e) =>
                            setHostRoomCode(e.target.value.toUpperCase())
                          }
                          autoComplete="off"
                          className="w-full bg-neutral-900/80 border border-neutral-700 rounded-xl p-3 text-white font-black text-center uppercase tracking-widest focus:border-red-500 focus:outline-none transition-all text-sm h-[46px]"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2 block ml-1">
                          Cap Limit
                        </span>
                        <select
                          value={maxPlayers}
                          onChange={(e) =>
                            setMaxPlayers(Number(e.target.value))
                          }
                          className="w-full bg-neutral-900/80 border border-neutral-700 text-white font-bold rounded-xl p-3 focus:outline-none focus:border-red-500 transition-all text-sm h-[46px]"
                        >
                          <option value={2}>2 Players</option>
                          <option value={3}>3 Players</option>
                          <option value={4}>4 Players</option>
                          <option value={5}>5 Players</option>
                          <option value={6}>6 Players</option>
                        </select>
                      </div>
                    </div>

                    <button
                      onClick={handleCreateRoom}
                      className="w-full bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-black py-4 rounded-xl transition-all shadow-lg shadow-red-950/50 active:scale-[0.98] uppercase tracking-wider text-sm"
                    >
                      Open Arena
                    </button>
                  </div>

                  <button
                    onClick={() => setMode("select")}
                    className="w-full text-center text-xs font-bold text-neutral-500 hover:text-neutral-300 uppercase tracking-widest pt-2 transition-colors"
                  >
                    ← Back To Options
                  </button>
                </motion.div>
              )}

              {mode === "join" && (
                /* --- C: DEDICATED JOIN FORM --- */
                <motion.div
                  key="join-screen"
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  className="space-y-5"
                >
                  <div>
                    <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2 block ml-1">
                      Challenger Identity
                    </label>
                    <input
                      type="text"
                      placeholder="Enter your alias..."
                      maxLength={12}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="w-full bg-neutral-950/60 border border-neutral-800 rounded-xl p-4 text-white font-bold placeholder-neutral-600 focus:outline-none focus:border-cyan-500 transition-all shadow-inner"
                    />
                  </div>

                  <div className="bg-neutral-950/50 p-5 rounded-2xl border border-neutral-800/80 space-y-4">
                    <div>
                      <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2 block ml-1">
                        Target Room Code
                      </span>
                      <input
                        type="text"
                        placeholder="ENTER ACCESS KEY"
                        maxLength={8}
                        value={joinCode}
                        onChange={(e) =>
                          setJoinCode(e.target.value.toUpperCase())
                        }
                        className="w-full bg-neutral-900 border border-neutral-700 rounded-xl p-4 text-white placeholder-neutral-600 uppercase text-center font-black focus:outline-none focus:border-cyan-500 transition-all text-sm shadow-inner tracking-widest h-[52px]"
                      />
                    </div>

                    <button
                      onClick={handleJoinRoom}
                      className="w-full bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white font-black py-4 rounded-xl transition-all shadow-lg shadow-cyan-950/50 active:scale-[0.98] uppercase tracking-wider text-sm"
                    >
                      Connect to Table
                    </button>
                  </div>

                  <button
                    onClick={() => setMode("select")}
                    className="w-full text-center text-xs font-bold text-neutral-500 hover:text-neutral-300 uppercase tracking-widest pt-2 transition-colors"
                  >
                    ← Back To Options
                  </button>
                </motion.div>
              )}
            </>
          ) : (
            /* ===================================================
               STATE 2: THE WAITING LOBBY GRID
               =================================================== */
            <motion.div
              key="waiting"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center"
            >
              <p className="text-neutral-400 text-xs font-black uppercase tracking-widest mb-2">
                Room Access Key
              </p>
              <div className="bg-neutral-950 border border-neutral-800 px-8 py-4 rounded-2xl mb-6 shadow-inner relative group">
                <div className="absolute inset-0 bg-cyan-500/5 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <h2 className="text-4xl font-black text-cyan-400 tracking-widest relative z-10 select-all">
                  {roomCode}
                </h2>
              </div>

              <div className="w-full bg-neutral-950/60 rounded-2xl p-5 border border-neutral-800/60 mb-6">
                <div className="flex justify-between items-center mb-4 px-1">
                  <span className="text-xs font-black text-neutral-400 tracking-wider">
                    CONNECTED SEATS
                  </span>
                  <span className="text-xs font-black text-cyan-400 bg-cyan-950/40 border border-cyan-800/30 px-2 py-0.5 rounded-md">
                    {players.length} / {maxPlayers}
                  </span>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                  {players.map((p, index) => (
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={p.id}
                      className="flex items-center justify-between bg-neutral-900/80 p-3 rounded-xl border border-neutral-800/60 transition-colors hover:bg-neutral-800/40"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shadow-md ${
                            index === 0
                              ? "bg-gradient-to-br from-red-600 to-red-500 text-white"
                              : "bg-neutral-800 text-neutral-400"
                          }`}
                        >
                          {index === 0 ? "👑" : index + 1}
                        </div>
                        <span className="font-bold text-sm text-neutral-200 tracking-wide uppercase">
                          {p.name}
                        </span>
                      </div>
                      {index === 0 && (
                        <span className="text-[9px] font-black text-yellow-500 uppercase tracking-widest bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 rounded">
                          Host
                        </span>
                      )}
                    </motion.div>
                  ))}

                  {/* Empty Places */}
                  {[...Array(maxPlayers - players.length)].map((_, i) => (
                    <div
                      key={`empty-${i}`}
                      className="flex items-center gap-3 bg-neutral-950/20 p-3 rounded-xl border border-dashed border-neutral-800/60 opacity-40 select-none"
                    >
                      <div className="w-8 h-8 rounded-full border border-dashed border-neutral-700 flex items-center justify-center text-neutral-600 font-bold text-xs">
                        •
                      </div>
                      <span className="font-semibold text-xs text-neutral-600 italic tracking-wider">
                        Awaiting Challenger...
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {isHost ? (
                <button
                  onClick={handleStartGame}
                  disabled={players.length < 2}
                  className={`w-full font-black py-4 rounded-xl transition-all shadow-lg uppercase tracking-wider text-sm select-none ${
                    players.length >= 2
                      ? "bg-gradient-to-r from-green-600 to-green-500 text-neutral-950 shadow-green-500/20 hover:from-green-500 hover:to-green-400 active:scale-[0.98]"
                      : "bg-neutral-800/80 text-neutral-500 cursor-not-allowed border border-neutral-700/30 shadow-none"
                  }`}
                >
                  {players.length >= 2 ? "Launch Match" : "Need 2+ Players"}
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2.5 py-2 text-neutral-400 text-xs font-black tracking-widest uppercase bg-neutral-900/40 w-full rounded-xl border border-neutral-800/40">
                  <div className="w-3.5 h-3.5 border-2 border-neutral-700 border-t-cyan-500 rounded-full animate-spin"></div>
                  Waiting for Host Authority...
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default UnoLobby;
