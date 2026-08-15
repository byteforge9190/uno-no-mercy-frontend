import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

// ==========================================
// CASINO-THEMED UNO CARD (Face Up)
// ==========================================
const UnoCard = ({ card, onClick, isPlayable = true }) => {
  if (!card) return null;

  const getDisplayText = (val) => {
    switch (val) {
      case "skip":
        return "⃠";
      case "reverse":
        return "⇄";
      case "draw2":
        return "+2";
      case "discardAll":
        return "ALL";
      case "skipEveryone":
        return "⏭";
      case "wild":
        return "WILD";
      case "wildDraw4":
        return "+4";
      case "wildDraw6":
        return "+6";
      case "wildDraw10":
        return "+10";
      case "wildColorRoulette":
        return "🎨";
      default:
        return val;
    }
  };

  const displayValue = getDisplayText(card.value);
  const isWild = card.color === "wild";

  const colorMap = {
    red: "bg-gradient-to-br from-red-700 to-red-900",
    blue: "bg-gradient-to-br from-blue-700 to-blue-900",
    green: "bg-gradient-to-br from-green-700 to-green-900",
    yellow: "bg-gradient-to-br from-yellow-500 to-yellow-700",
    wild: "bg-gradient-to-br from-neutral-800 to-black",
  };

  const innerTextColorMap = {
    red: "text-red-800",
    blue: "text-blue-800",
    green: "text-green-800",
    yellow: "text-yellow-700",
    wild: "text-black",
  };

  const bgClass = colorMap[card.color] || "bg-neutral-800";
  const innerTextClass = innerTextColorMap[card.color] || "text-black";

  return (
    <div
      onClick={() => onClick && onClick(card)}
      className={`relative shrink-0 w-10 h-14 sm:w-14 sm:h-20 lg:w-20 lg:h-32 xl:w-24 xl:h-36 rounded md:rounded-xl border-[1px] md:border-[2px] lg:border-[3px] flex flex-col justify-between p-0.5 lg:p-1.5 cursor-pointer select-none transition-all duration-200 ${bgClass} ${
        !isPlayable
          ? "brightness-[0.4] cursor-not-allowed border-neutral-600"
          : "border-amber-400 shadow-[0_4px_10px_rgba(0,0,0,0.6)] lg:shadow-[0_8px_15px_rgba(0,0,0,0.6)] hover:shadow-[0_12px_25px_rgba(0,0,0,0.8)] hover:-translate-y-2"
      }`}
    >
      <div className="text-amber-100 font-serif font-black text-[6px] sm:text-[8px] lg:text-sm leading-none drop-shadow-md">
        {displayValue}
      </div>

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[75%] h-[55%] bg-[#FDFBF7] rounded-[50%] flex items-center justify-center shadow-[inset_0_1px_4px_rgba(0,0,0,0.5)] border lg:border-2 border-amber-500/50">
        <div
          className={`font-serif font-black text-xs sm:text-lg lg:text-3xl tracking-tighter ${isWild ? "bg-gradient-to-br from-red-600 via-yellow-600 to-blue-600 text-transparent bg-clip-text" : innerTextClass}`}
        >
          {displayValue}
        </div>
      </div>

      <div className="text-amber-100 font-serif font-black text-[6px] sm:text-[8px] lg:text-sm leading-none rotate-180 drop-shadow-md">
        {displayValue}
      </div>
    </div>
  );
};

// ==========================================
// CASINO-THEMED UNO CARD (Face Down Mini)
// ==========================================
const FaceDownCard = ({ index, isMobile }) => (
  <div
    className="w-3 h-5 md:w-6 md:h-9 bg-gradient-to-br from-slate-900 to-black border border-amber-600/80 rounded flex items-center justify-center shadow-lg transition-all"
    style={{
      transform: `rotate(${Math.random() * 8 - 4}deg)`,
      marginLeft: index === 0 ? "0px" : isMobile ? "-8px" : "-14px",
      zIndex: index,
    }}
  >
    <div className="w-[65%] h-[55%] bg-[#FDFBF7] rounded-[50%] flex items-center justify-center border border-amber-500/60 shadow-[inset_0_1px_3px_rgba(0,0,0,0.4)]">
      <span className="text-[3px] md:text-[5px] text-slate-900 font-serif font-black -rotate-12">
        UNO
      </span>
    </div>
  </div>
);

// ==========================================
// MAIN GAME COMPONENT
// ==========================================
const UnoGame = ({ socket, roomData, playerInfo }) => {
  const navigate = useNavigate();
  const [gameState, setGameState] = useState(roomData?.gameState || null);
  const [players, setPlayers] = useState(roomData?.players || []);

  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [colorModalOpen, setColorModalOpen] = useState(false);
  const [pendingWildCard, setPendingWildCard] = useState(null);

  const [discardAllModalOpen, setDiscardAllModalOpen] = useState(false);
  const [pendingDiscardAllCard, setPendingDiscardAllCard] = useState(null);
  const [discardAllCandidates, setDiscardAllCandidates] = useState([]);
  const [selectedDiscardCards, setSelectedDiscardCards] = useState([]);

  const [winner, setWinner] = useState(null);
  const [unoAlert, setUnoAlert] = useState("");
  const [systemMsg, setSystemMsg] = useState("");
  const [timeLeft, setTimeLeft] = useState(30);

  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    setTimeLeft(30);
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [gameState?.currentTurnIndex]);

  useEffect(() => {
    if (!roomData) return navigate("/");

    const reconnectToGame = () => {
      socket.emit("joinRoom", {
        playerName: playerInfo.name,
        roomCode: roomData.code,
      });
    };

    if (socket.connected) reconnectToGame();
    socket.on("connect", reconnectToGame);

    socket.on("gameStateUpdated", (newState) => {
      setGameState(newState.gameState);
      setPlayers(newState.players);
      setTargetModalOpen(false);
    });

    socket.on("chooseSwapTarget", () => setTargetModalOpen(true));

    socket.on("error", (err) => {
      setSystemMsg("🎲 " + err.message);
      setTimeout(() => setSystemMsg(""), 3500);
    });

    socket.on("gameOver", (data) => {
      setPlayers(data.players);
      setWinner(data.winner);
    });

    socket.on("unoDeclared", (data) => {
      setUnoAlert(`${data.playerName} HAS UNO!`);
      setTimeout(() => setUnoAlert(""), 4000);
    });

    return () => {
      socket.off("connect", reconnectToGame);
      socket.off("gameStateUpdated");
      socket.off("chooseSwapTarget");
      socket.off("error");
      socket.off("gameOver");
      socket.off("unoDeclared");
    };
  }, [socket, roomData, playerInfo, navigate]);

  if (!gameState)
    return (
      <div className="min-h-screen bg-[#0F172A] text-amber-500 flex items-center justify-center font-serif font-black tracking-widest uppercase text-sm md:text-base">
        Approaching the table...
      </div>
    );

  const myPlayer = players.find((p) => p.name === playerInfo.name);
  const myHand = myPlayer?.hand || [];
  const opponents = players.filter((p) => p.name !== playerInfo.name);
  const activeCard = gameState.discardPile[gameState.discardPile.length - 1];

  const visibleDiscardPile = gameState.discardPile.slice(-20);

  const currentTurnPlayer = players[gameState.currentTurnIndex];
  const nextTurnIndex =
    (gameState.currentTurnIndex + gameState.direction + players.length) %
    players.length;
  const nextTurnPlayer = players[nextTurnIndex];

  const isMyTurn = currentTurnPlayer?.name === playerInfo.name;
  const amINext = nextTurnPlayer?.name === playerInfo.name;

  // --- NEW LOGIC: Check if the player has ANY playable cards ---
  const hasPlayableCards = myHand.some((card) => {
    if (gameState.penaltyStack > 0) {
      return ["draw2", "wildDraw4", "wildDraw6", "wildDraw10"].includes(
        card.value,
      );
    }
    return (
      card.color === "wild" ||
      card.color === activeCard.color ||
      card.value === activeCard.value ||
      activeCard.color === "wild"
    );
  });

  // Highlight if it's their turn but they have no valid moves
  const highlightDrawDeck = isMyTurn && !hasPlayableCards;

  // --- Handlers ---
  const handleSelectTargetPlayer = (targetId) =>
    socket.emit("submitSwapTarget", {
      roomCode: roomData.code,
      targetPlayerId: targetId,
    });

  const handleDrawCard = () => {
    if (!isMyTurn) {
      return setSystemMsg("Wait your turn!");
    }
    socket.emit("drawCard", roomData.code);
  };

  const handlePlayCard = (card, isActuallyPlayable) => {
    if (!isActuallyPlayable)
      return setSystemMsg("That card cannot be played right now!");

    if (card.value === "discardAll") {
      const matchingCards = myHand.filter(
        (c) => c.color === card.color && c.id !== card.id,
      );
      if (matchingCards.length > 0) {
        setPendingDiscardAllCard(card);
        setDiscardAllCandidates(matchingCards);
        setSelectedDiscardCards([]);
        setDiscardAllModalOpen(true);
        return;
      }
    }
    if (card.color === "wild") {
      setPendingWildCard(card);
      setColorModalOpen(true);
      return;
    }
    socket.emit("playCard", { roomCode: roomData.code, cardIds: [card.id] });
  };

  const handleColorChosen = (chosenColor) => {
    socket.emit("playCard", {
      roomCode: roomData.code,
      cardIds: [pendingWildCard.id],
      chosenColor: chosenColor,
    });
    setColorModalOpen(false);
    setPendingWildCard(null);
  };

  const toggleDiscardSelection = (cardId) => {
    setSelectedDiscardCards((prev) =>
      prev.includes(cardId)
        ? prev.filter((id) => id !== cardId)
        : [...prev, cardId],
    );
  };

  const confirmDiscardAll = () => {
    const finalCombo = [pendingDiscardAllCard.id, ...selectedDiscardCards];
    socket.emit("playCard", { roomCode: roomData.code, cardIds: finalCombo });
    setDiscardAllModalOpen(false);
    setPendingDiscardAllCard(null);
  };

  // --- Clean UI Calculations ---
  const getCardTransform = (index, totalCards) => {
    const middleIndex = (totalCards - 1) / 2;
    const rotationPerCard = totalCards > 10 ? (isMobile ? 3 : 2) : 4;
    const angle = (index - middleIndex) * rotationPerCard;
    const yOffset =
      Math.abs(index - middleIndex) * (totalCards > 10 ? 1.5 : 2.5);
    return { angle, yOffset };
  };

  const getOpponentPosition = (index, total) => {
    const startAngle = 160;
    const endAngle = 20;
    const angle =
      total === 1
        ? 90
        : startAngle - index * ((startAngle - endAngle) / (total - 1));
    const rad = (angle * Math.PI) / 180;

    // Flattened Arc for Mobile: Keeps them tightly pinned to the top edge
    const rx = isMobile ? 42 : 45;
    const ry = isMobile ? 18 : 40;
    const x = 50 + Math.cos(rad) * rx;
    const y = isMobile ? 20 : 45; // Shifts the whole center of the arc UP on mobile
    return { left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" };
  };

  return (
    <div className="min-h-[100dvh] bg-[#0F172A] flex flex-col justify-between overflow-hidden relative font-serif text-white selection:bg-transparent">
      {/* 🔴 PORTRAIT MODE OVERLAY BLOCKER 🔴 */}
      <div className="hidden portrait:flex fixed inset-0 z-[99999] bg-slate-950 flex-col items-center justify-center p-6 text-center touch-none">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-24 h-24 text-amber-500 mb-8 animate-[pulse_2s_ease-in-out_infinite] -rotate-90"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
        </svg>

        <h1 className="text-3xl md:text-4xl font-black font-serif italic text-amber-500 tracking-widest uppercase mb-4 shadow-black drop-shadow-lg">
          Rotate Device
        </h1>
        <p className="text-slate-300 font-medium tracking-wide">
          Please turn your phone sideways to play No Mercy.
        </p>
      </div>

      {/* System Message Toast */}
      <AnimatePresence>
        {systemMsg && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-2 md:top-6 left-1/2 -translate-x-1/2 z-[300] bg-slate-900 border border-amber-500 text-amber-400 px-4 py-2 md:px-6 md:py-3 rounded-full shadow-lg font-bold tracking-widest uppercase text-[10px] md:text-sm text-center"
          >
            {systemMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* VERTICAL HUD - ULTRA COMPACT FOR MOBILE */}
      <div className="absolute bottom-1 md:bottom-8 left-1 md:left-6 z-[100] bg-slate-900/90 border border-amber-500/50 px-2 py-1.5 md:px-5 md:py-4 rounded-lg md:rounded-xl shadow-xl backdrop-blur-md flex flex-col items-center gap-0.5 md:gap-2 transition-all min-w-[60px] md:min-w-[120px] scale-[0.65] md:scale-100 origin-bottom-left">
        <div className="flex flex-col items-center w-full">
          <span className="text-[7px] md:text-[10px] text-slate-400 tracking-widest uppercase mb-0.5 font-semibold">
            Current Turn
          </span>
          <span className="text-[9px] md:text-[14px] font-black tracking-wider uppercase text-amber-400 truncate w-full text-center">
            {isMyTurn ? "YOU" : currentTurnPlayer?.name}
          </span>
        </div>
        <div className="w-full h-px bg-slate-700 my-0.5 md:my-1"></div>
        <div className="flex flex-col items-center justify-center w-full">
          {/* CHANGE THE FONT SIZE HERE 👇 */}
          <span
            className={`font-mono text-[10px] md:text-[18px] font-bold tracking-widest ${timeLeft <= 5 ? "text-red-500 animate-pulse" : "text-white"}`}
          >
            00:{timeLeft.toString().padStart(2, "0")}
          </span>
        </div>
        <div className="w-full h-px bg-slate-700 my-0.5 md:my-1"></div>
        <div className="flex flex-col items-center w-full">
          <span className="text-[7px] md:text-[10px] text-slate-500 tracking-widest uppercase mb-0.5 font-semibold">
            Up Next
          </span>
          <span className="text-[8px] md:text-[12px] font-bold tracking-wider uppercase text-slate-300 truncate w-full text-center">
            {amINext ? "YOU" : nextTurnPlayer?.name}
          </span>
        </div>
      </div>

      {/* AMBIENT CASINO LIGHTING */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black pointer-events-none z-0"></div>

      {/* CASINO TABLE WATERMARK */}
      <div className="absolute top-[45%] md:top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95vw] md:w-[85vw] h-[65vh] md:h-[75vh] rounded-[150px] md:rounded-[300px] bg-emerald-900 border-[6px] md:border-[16px] border-[#5C3A21] shadow-[0_20px_40px_rgba(0,0,0,0.6),inset_0_0_80px_rgba(0,0,0,0.8)] flex items-center justify-center z-0">
        <span className="text-emerald-950/30 font-serif text-2xl md:text-5xl font-black tracking-[0.4em] uppercase drop-shadow-sm pointer-events-none relative z-10">
          NO MERCY
        </span>
      </div>

      <AnimatePresence>
        {unoAlert && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: "-50%", x: "-50%" }}
            animate={{ scale: 1, opacity: 1, y: "-50%", x: "-50%" }}
            exit={{ scale: 1.2, opacity: 0, y: "-50%", x: "-50%" }}
            className="fixed top-1/2 left-1/2 z-[200] pointer-events-none"
          >
            <h1 className="text-4xl md:text-[6rem] font-black font-serif italic text-amber-400 tracking-tighter drop-shadow-[0_0_40px_rgba(251,191,36,0.6)] whitespace-nowrap uppercase">
              {unoAlert}
            </h1>
          </motion.div>
        )}
      </AnimatePresence>

      {/* OPPONENTS - Shrunk down and pinned to the top edge */}
      <div className="absolute top-[2%] md:top-[8%] left-0 w-full h-[60%] z-10 pointer-events-none">
        {opponents.map((opp, index) => {
          const isOppTurn = currentTurnPlayer?.name === opp.name;
          const isNextTurn = nextTurnPlayer?.name === opp.name;
          const pos = getOpponentPosition(index, opponents.length);
          const oppCardCount = opp.hand?.length || 0;
          const maxVisibleCards = Math.min(oppCardCount, 10);

          return (
            <div
              key={opp.id}
              className="absolute flex flex-col items-center pointer-events-auto transition-all duration-500 ease-out"
              style={pos}
            >
              <div
                className={`w-6 h-6 md:w-14 md:h-14 rounded-full flex items-center justify-center font-black text-[10px] md:text-2xl border-[1.5px] md:border-[3px] transition-all duration-300 relative ${
                  isOppTurn
                    ? "bg-amber-500 border-white shadow-[0_0_20px_rgba(251,191,36,0.8)] text-slate-900 z-20 scale-110"
                    : isNextTurn
                      ? "bg-slate-700 border-amber-500/80 shadow-[0_0_10px_rgba(251,191,36,0.3)] text-amber-200"
                      : "bg-slate-800 border-slate-600 text-slate-400 shadow-md"
                }`}
              >
                {opp.name[0].toUpperCase()}
              </div>

              <div
                className={`bg-slate-900/90 border px-1.5 py-0.5 md:px-4 md:py-1.5 rounded-full mt-1 md:mt-3 mb-0.5 md:mb-2 shadow-lg flex flex-col items-center transition-colors ${isOppTurn ? "border-amber-400" : "border-slate-700"}`}
              >
                <span
                  className={`text-[7px] md:text-sm font-bold tracking-widest uppercase truncate max-w-[60px] md:max-w-[100px] ${isOppTurn ? "text-amber-400" : "text-slate-300"}`}
                >
                  {opp.name}
                </span>
              </div>

              <div className="flex items-center justify-center w-full relative">
                {Array.from({ length: maxVisibleCards }).map((_, i) => (
                  <FaceDownCard key={i} index={i} isMobile={isMobile} />
                ))}
                {oppCardCount > 10 && (
                  <span className="absolute -right-4 md:-right-6 text-amber-500 text-[7px] md:text-xs font-black">
                    +{oppCardCount - 10}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CENTER TABLE AREA */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10 overflow-hidden pt-[2vh]">
        {/* COMPACT DISCARD SPREAD */}
        <div className="absolute top-[45%] md:top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-14 sm:w-14 sm:h-20 lg:w-20 lg:h-32 xl:w-24 xl:h-36 pointer-events-none">
          <AnimatePresence>
            {visibleDiscardPile.map((card, index) => {
              const isTopCard = index === visibleDiscardPile.length - 1;
              const randX = Math.sin(index * 13.5) * 15;
              const randY = Math.cos(index * 17.2) * 15;
              const randomRot = Math.sin(index * 8.5) * 35;

              return (
                <motion.div
                  key={card.id || index}
                  initial={{ opacity: 0, scale: 1.5, y: -100 }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    x: randX,
                    y: randY,
                    rotateZ: randomRot,
                  }}
                  transition={{ type: "spring", stiffness: 250, damping: 25 }}
                  style={{ zIndex: isTopCard ? 200 : index }}
                  className="absolute top-1/2 left-1/2 w-10 h-14 sm:w-14 sm:h-20 lg:w-20 lg:h-32 xl:w-24 xl:h-36 -translate-x-1/2 -translate-y-1/2"
                >
                  <div
                    className={`w-full h-full transition-all duration-300 ${isTopCard ? "shadow-[0_0_25px_rgba(251,191,36,0.5)] ring-2 ring-amber-300 rounded-lg lg:rounded-xl" : "shadow-md"}`}
                  >
                    <UnoCard card={card} isPlayable={false} />
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* PLAYER HAND AREA - UNO button removed for maximum space */}
      <div className="relative z-20 pb-2 md:pb-6 flex flex-col items-center w-full mt-auto pointer-events-auto">
        <div className="flex justify-center relative w-full max-w-4xl h-14 sm:h-28 lg:h-40 xl:h-48 perspective-[1000px]">
          <AnimatePresence>
            {myHand.map((card, index) => {
              const { angle, yOffset } = getCardTransform(index, myHand.length);

              const spacing =
                myHand.length > 15
                  ? isMobile
                    ? -14
                    : -55
                  : myHand.length > 8
                    ? isMobile
                      ? -8
                      : -35
                    : isMobile
                      ? -4
                      : -15;

              const isOriginallyWild = card.color === "wild";
              let isValidMove = false;

              if (gameState.penaltyStack > 0) {
                isValidMove = [
                  "draw2",
                  "wildDraw4",
                  "wildDraw6",
                  "wildDraw10",
                ].includes(card.value);
              } else {
                isValidMove =
                  isOriginallyWild ||
                  card.color === activeCard.color ||
                  card.value === activeCard.value ||
                  activeCard.color === "wild";
              }

              const isPlayableNow = isMyTurn && isValidMove;
              const currentY = isPlayableNow ? yOffset - 20 : yOffset;

              return (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, rotate: angle, y: currentY }}
                  exit={{ opacity: 0, scale: 0.8, y: -50 }}
                  whileHover={
                    isPlayableNow
                      ? { scale: 1.08, y: currentY - 15, zIndex: 100 }
                      : {}
                  }
                  style={{
                    marginLeft: index === 0 ? "0px" : `${spacing}px`,
                    zIndex: index,
                    transformOrigin: "bottom center",
                  }}
                  className="relative cursor-pointer shrink-0"
                >
                  <UnoCard
                    card={card}
                    onClick={() => handlePlayCard(card, isPlayableNow)}
                    isPlayable={isPlayableNow}
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* 🟢 DRAW DECK - SHIFTED AWAY FROM HUD WITH HIGHLIGHT LOGIC 🟢 */}
      <button
        type="button"
        onClick={handleDrawCard}
        className="absolute top-[45%] left-[12%] md:top-[35%] md:left-[22%] -translate-x-1/2 -translate-y-1/2 w-10 h-14 sm:w-14 sm:h-20 lg:w-20 lg:h-32 xl:w-24 xl:h-36 z-[9999] cursor-pointer hover:scale-105 active:scale-95 transition-transform shadow-2xl focus:outline-none"
      >
        {highlightDrawDeck && (
          <div className="absolute -top-6 md:-top-8 text-amber-400 font-black text-[8px] md:text-sm animate-bounce whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] pointer-events-none">
            MUST DRAW!
          </div>
        )}
        <div
          className={`w-full h-full border-[1px] md:border-[3px] rounded md:rounded-xl flex flex-col items-center justify-center transition-all duration-300 ${
            gameState.penaltyStack > 0
              ? "bg-red-900 border-amber-400 shadow-[0_0_15px_rgba(239,68,68,0.5)]"
              : highlightDrawDeck
                ? "bg-slate-700 border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.9)] ring-2 md:ring-4 ring-amber-400 animate-pulse"
                : "bg-slate-800 border-slate-500"
          }`}
        >
          <div className="w-[80%] h-[80%] border border-dashed border-white/30 rounded-sm md:rounded-lg flex items-center justify-center bg-slate-900 pointer-events-none">
            <span className="text-amber-500 font-serif font-black -rotate-45 text-[6px] md:text-sm lg:text-lg tracking-widest">
              DRAW
            </span>
          </div>
          {gameState.penaltyStack > 0 && (
            <div className="absolute -bottom-3 md:-bottom-4 bg-red-700 text-amber-100 font-black text-[8px] md:text-sm px-2 py-0.5 md:px-4 md:py-1.5 rounded-full border border-amber-400 shadow-lg animate-pulse whitespace-nowrap pointer-events-none">
              +{gameState.penaltyStack}
            </div>
          )}
        </div>
      </button>

      {/* CASINO MODALS */}
      <AnimatePresence>
        {discardAllModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[150] flex items-center justify-center p-4 pointer-events-auto"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-3xl bg-slate-900 border border-amber-600 rounded-2xl p-6 md:p-12 text-center shadow-2xl"
            >
              <h3 className="text-xl md:text-3xl font-serif font-black italic tracking-widest text-amber-500 mb-2 uppercase">
                Build Combo
              </h3>
              <p className="text-amber-200/60 text-xs md:text-sm mb-6 font-medium">
                Select matching cards. The{" "}
                <strong className="text-amber-400">LAST</strong> card dictates
                the action.
              </p>

              <div className="flex justify-center flex-wrap gap-3 md:gap-6 mb-6 min-h-[100px] md:min-h-[140px]">
                {discardAllCandidates.map((card) => {
                  const isSelected = selectedDiscardCards.includes(card.id);
                  const orderIndex = selectedDiscardCards.indexOf(card.id) + 1;
                  return (
                    <div
                      key={card.id}
                      className="relative cursor-pointer group"
                      onClick={() => toggleDiscardSelection(card.id)}
                    >
                      <div
                        className={`transition-all duration-200 ${isSelected ? "scale-105 shadow-[0_0_15px_rgba(251,191,36,0.4)] ring-2 ring-amber-400 rounded-lg" : "opacity-70 group-hover:opacity-100 group-hover:-translate-y-1"}`}
                      >
                        <UnoCard card={card} isPlayable={false} />
                      </div>
                      <AnimatePresence>
                        {isSelected && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0 }}
                            className="absolute -top-2 -right-2 w-5 h-5 md:w-8 md:h-8 bg-amber-500 rounded-full border border-slate-900 flex items-center justify-center font-black text-[10px] md:text-sm text-slate-900 z-10 shadow-md"
                          >
                            {orderIndex}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-3 justify-center mt-6 pt-4 border-t border-amber-900/30">
                <button
                  onClick={() => setDiscardAllModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-amber-100 px-4 py-2 md:px-6 md:py-2.5 rounded-lg font-bold text-xs md:text-sm transition-colors uppercase tracking-wider border border-slate-600"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDiscardAll}
                  className="bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-900 px-6 py-2 md:px-8 md:py-2.5 rounded-lg font-black text-xs md:text-sm shadow-md transition-all hover:scale-105 active:scale-95 uppercase tracking-widest"
                >
                  Play {selectedDiscardCards.length + 1}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {targetModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[150] flex items-center justify-center p-4 pointer-events-auto"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-slate-900 border border-amber-600 rounded-2xl p-6 md:p-8 text-center shadow-2xl"
            >
              <h3 className="text-lg md:text-2xl font-serif font-black italic tracking-widest text-amber-500 mb-4 md:mb-6 uppercase">
                Select Target
              </h3>
              <div className="space-y-2 md:space-y-3">
                {opponents.map((opp) => (
                  <button
                    key={opp.id}
                    onClick={() => handleSelectTargetPlayer(opp.id)}
                    className="w-full bg-slate-800 hover:bg-amber-600 border border-slate-700 hover:border-amber-500 text-amber-100 hover:text-slate-900 font-bold py-2 px-4 md:py-3 md:px-6 rounded-xl transition-all tracking-widest uppercase text-xs md:text-sm flex justify-between items-center"
                  >
                    <span>{opp.name}</span>
                    <span className="opacity-80 text-[10px] md:text-xs">
                      {opp.hand?.length} Cards
                    </span>
                  </button>
                ))}
                <button
                  onClick={() => handleSelectTargetPlayer(null)}
                  className="w-full bg-transparent hover:bg-slate-800 text-slate-400 hover:text-slate-200 font-bold py-2 md:py-3 rounded-lg mt-2 md:mt-4 text-[10px] md:text-xs tracking-widest uppercase transition-colors"
                >
                  Keep My Hand
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {colorModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[150] flex items-center justify-center p-4 pointer-events-auto"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-[250px] md:max-w-sm bg-slate-900 border border-amber-600 rounded-2xl p-6 md:p-8 text-center shadow-2xl"
            >
              <h3 className="text-xl md:text-3xl font-serif font-black italic tracking-widest text-amber-500 mb-4 md:mb-6 uppercase">
                Choose Color
              </h3>
              <div className="grid grid-cols-2 gap-3 md:gap-4">
                <button
                  onClick={() => handleColorChosen("red")}
                  className="h-16 md:h-32 bg-gradient-to-br from-red-600 to-red-800 rounded-xl border-2 border-red-400/50 hover:border-white hover:scale-105 active:scale-95 transition-all shadow-md"
                ></button>
                <button
                  onClick={() => handleColorChosen("blue")}
                  className="h-16 md:h-32 bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl border-2 border-blue-400/50 hover:border-white hover:scale-105 active:scale-95 transition-all shadow-md"
                ></button>
                <button
                  onClick={() => handleColorChosen("green")}
                  className="h-16 md:h-32 bg-gradient-to-br from-green-600 to-green-800 rounded-xl border-2 border-green-400/50 hover:border-white hover:scale-105 active:scale-95 transition-all shadow-md"
                ></button>
                <button
                  onClick={() => handleColorChosen("yellow")}
                  className="h-16 md:h-32 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl border-2 border-yellow-300/50 hover:border-white hover:scale-105 active:scale-95 transition-all shadow-md"
                ></button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {winner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-slate-950/90 backdrop-blur-lg z-[200] flex flex-col items-center justify-center p-4 pointer-events-auto"
          >
            <motion.div
              initial={{ scale: 0.8, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="text-center"
            >
              <h1 className="text-5xl md:text-[8rem] font-serif font-black italic tracking-tighter text-amber-500 drop-shadow-[0_0_40px_rgba(217,119,6,0.5)] mb-2 md:mb-4">
                VICTORY
              </h1>
              <p className="text-sm md:text-2xl text-amber-100 font-medium mb-6 md:mb-10 uppercase tracking-widest">
                <strong className="text-amber-400 font-black">
                  {winner.name}
                </strong>{" "}
                clears the table.
              </p>
              <button
                onClick={() => {
                  sessionStorage.clear();
                  window.location.href = "/";
                }}
                className="bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-900 font-black text-xs md:text-lg py-2 md:py-4 px-8 md:px-12 rounded-full shadow-lg transition-all hover:scale-105 active:scale-95 tracking-widest uppercase border border-amber-300"
              >
                Return to Lobby
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UnoGame;
