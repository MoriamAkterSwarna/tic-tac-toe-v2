// ============================================
// GAME STATE VARIABLES
// ============================================
let gameBoard = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let gameActive = false;
let difficulty = "easy"; // easy, medium, hard, impossible
let firstPlayer = "human"; // human or computer
let soundEnabled = true;

// Score tracking
let scores = {
  player: 0,
  computer: 0,
  draws: 0,
};

// Move history
let moveHistory = [];
let moveCount = 0;

// ============================================
// DOM ELEMENTS
// ============================================
const settingsPanel = document.getElementById("settingsPanel");
const gameContainer = document.getElementById("gameContainer");
const startGameBtn = document.getElementById("startGameBtn");
const settingsIconBtn = document.getElementById("settingsIconBtn");
const difficultyButtons = document.querySelectorAll(".difficulty-btn");
const firstPlayerButtons = document.querySelectorAll(".first-btn");
const soundToggle = document.getElementById("soundToggle");

const cells = document.querySelectorAll(".cell");
const turnText = document.getElementById("turnText");
const statusMessage = document.getElementById("statusMessage");
const restartBtn = document.getElementById("restartBtn");
const undoBtn = document.getElementById("undoBtn");
const hintBtn = document.getElementById("hintBtn");
const difficultyBadge = document.getElementById("difficultyBadge");
const moveCountDisplay = document.getElementById("moveCount");
const historyList = document.getElementById("historyList");

const playerScoreEl = document.getElementById("playerScore");
const computerScoreEl = document.getElementById("computerScore");
const drawScoreEl = document.getElementById("drawScore");

// ============================================
// WINNING COMBINATIONS
// ============================================
const winningConditions = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8], // Rows
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8], // Columns
  [0, 4, 8],
  [2, 4, 6], // Diagonals
];

// ============================================
// SOUND EFFECTS (using Web Audio API)
// ============================================
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
  if (!soundEnabled) return;

  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  switch (type) {
    case "move":
      oscillator.frequency.value = 400;
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + 0.1
      );
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
      break;
    case "win":
      oscillator.frequency.value = 600;
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + 0.3
      );
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
      break;
    case "lose":
      oscillator.frequency.value = 200;
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + 0.4
      );
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.4);
      break;
  }
}

// ============================================
// SETTINGS PANEL HANDLERS
// ============================================
difficultyButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    difficultyButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    difficulty = btn.dataset.difficulty;
  });
});

firstPlayerButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    firstPlayerButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    firstPlayer = btn.dataset.first;
  });
});

soundToggle.addEventListener("change", (e) => {
  soundEnabled = e.target.checked;
});

startGameBtn.addEventListener("click", () => {
  settingsPanel.style.display = "none";
  gameContainer.style.display = "block";
  difficultyBadge.textContent =
    difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
  initializeGame();
});

settingsIconBtn.addEventListener("click", () => {
  gameContainer.style.display = "none";
  settingsPanel.style.display = "flex";
});

// ============================================
// GAME INITIALIZATION
// ============================================
function initializeGame() {
  gameBoard = ["", "", "", "", "", "", "", "", ""];
  currentPlayer = firstPlayer === "human" ? "X" : "O";
  gameActive = true;
  moveHistory = [];
  moveCount = 0;

  updateMoveCount();
  updateHistory();

  cells.forEach((cell) => {
    cell.textContent = "";
    cell.classList.remove("taken", "x", "o", "winner", "hint-cell");
    cell.addEventListener("click", handleCellClick);
  });

  restartBtn.addEventListener("click", restartGame);
  undoBtn.addEventListener("click", undoMove);
  hintBtn.addEventListener("click", showHint);

  statusMessage.textContent = "";
  statusMessage.classList.remove(
    "winner-message",
    "draw-message",
    "lose-message"
  );
  undoBtn.disabled = true;
  hintBtn.disabled = false;

  if (firstPlayer === "computer") {
    turnText.textContent = "AI is thinking...";
    setTimeout(makeComputerMove, 800);
  } else {
    turnText.textContent = "Your Turn";
  }
}

// ============================================
// CELL CLICK HANDLER
// ============================================
function handleCellClick(event) {
  const clickedCell = event.target;
  const clickedIndex = parseInt(clickedCell.getAttribute("data-index"));

  if (gameBoard[clickedIndex] !== "" || !gameActive || currentPlayer === "O") {
    return;
  }

  playSound("move");
  updateCell(clickedCell, clickedIndex);
  moveHistory.push({ index: clickedIndex, player: currentPlayer });
  undoBtn.disabled = false;
  checkResult();
}

// ============================================
// UPDATE CELL
// ============================================
function updateCell(cell, index) {
  gameBoard[index] = currentPlayer;
  cell.textContent = currentPlayer;
  cell.classList.add("taken", currentPlayer.toLowerCase());
  cell.style.animation = "popIn 0.3s ease";
  moveCount++;
  updateMoveCount();
  updateHistory();
}

// ============================================
// CHECK RESULT
// ============================================
function checkResult() {
  let roundWon = false;
  let winningCombination = [];

  for (let condition of winningConditions) {
    const [a, b, c] = condition;
    if (
      gameBoard[a] &&
      gameBoard[a] === gameBoard[b] &&
      gameBoard[a] === gameBoard[c]
    ) {
      roundWon = true;
      winningCombination = condition;
      break;
    }
  }

  if (roundWon) {
    announceWinner(winningCombination);
    return;
  }

  if (!gameBoard.includes("")) {
    announceDraw();
    return;
  }

  switchPlayer();
}

// ============================================
// ANNOUNCE WINNER
// ============================================
function announceWinner(winningCombination) {
  const winner = currentPlayer;
  gameActive = false;

  if (winner === "X") {
    statusMessage.textContent = "🎉 You Win!";
    statusMessage.classList.add("winner-message");
    scores.player++;
    playerScoreEl.textContent = scores.player;
    playSound("win");
  } else {
    statusMessage.textContent = "😢 AI Wins!";
    statusMessage.classList.add("lose-message");
    scores.computer++;
    computerScoreEl.textContent = scores.computer;
    playSound("lose");
  }

  turnText.textContent = "Game Over";
  undoBtn.disabled = true;
  hintBtn.disabled = true;

  winningCombination.forEach((index) => {
    cells[index].classList.add("winner");
  });
}

// ============================================
// ANNOUNCE DRAW
// ============================================
function announceDraw() {
  statusMessage.textContent = "🤝 It's a Draw!";
  statusMessage.classList.add("draw-message");
  turnText.textContent = "Game Over";
  gameActive = false;
  scores.draws++;
  drawScoreEl.textContent = scores.draws;
  undoBtn.disabled = true;
  hintBtn.disabled = true;
}

// ============================================
// SWITCH PLAYER
// ============================================
function switchPlayer() {
  currentPlayer = currentPlayer === "X" ? "O" : "X";

  if (currentPlayer === "O" && gameActive) {
    turnText.textContent = "AI is thinking...";
    const delay =
      difficulty === "easy" ? 600 : difficulty === "medium" ? 800 : 1000;
    setTimeout(makeComputerMove, delay);
  } else {
    turnText.textContent = "Your Turn";
  }
}

// ============================================
// COMPUTER MOVE (AI Logic)
// ============================================
function makeComputerMove() {
  if (!gameActive) return;

  let moveIndex = -1;

  switch (difficulty) {
    case "easy":
      moveIndex = getRandomMove();
      break;
    case "medium":
      moveIndex = Math.random() < 0.5 ? getSmartMove() : getRandomMove();
      break;
    case "hard":
      moveIndex = Math.random() < 0.8 ? getSmartMove() : getRandomMove();
      break;
    case "impossible":
      moveIndex = minimaxMove();
      break;
  }

  if (moveIndex !== -1) {
    const cell = cells[moveIndex];
    playSound("move");
    updateCell(cell, moveIndex);
    moveHistory.push({ index: moveIndex, player: currentPlayer });
    checkResult();
  }
}

// ============================================
// RANDOM MOVE (Easy AI)
// ============================================
function getRandomMove() {
  const availableSpots = gameBoard
    .map((val, idx) => (val === "" ? idx : null))
    .filter((val) => val !== null);
  return availableSpots[Math.floor(Math.random() * availableSpots.length)];
}

// ============================================
// SMART MOVE (Medium/Hard AI)
// ============================================
function getSmartMove() {
  // Try to win
  let move = findWinningMove("O");
  if (move !== -1) return move;

  // Block player
  move = findWinningMove("X");
  if (move !== -1) return move;

  // Take center
  if (gameBoard[4] === "") return 4;

  // Take corners
  const corners = [0, 2, 6, 8];
  const availableCorners = corners.filter((i) => gameBoard[i] === "");
  if (availableCorners.length > 0) {
    return availableCorners[
      Math.floor(Math.random() * availableCorners.length)
    ];
  }

  // Take any spot
  return getRandomMove();
}

// ============================================
// FIND WINNING MOVE
// ============================================
function findWinningMove(player) {
  for (let condition of winningConditions) {
    const [a, b, c] = condition;
    const values = [gameBoard[a], gameBoard[b], gameBoard[c]];

    const playerCount = values.filter((v) => v === player).length;
    const emptyCount = values.filter((v) => v === "").length;

    if (playerCount === 2 && emptyCount === 1) {
      if (gameBoard[a] === "") return a;
      if (gameBoard[b] === "") return b;
      if (gameBoard[c] === "") return c;
    }
  }
  return -1;
}

// ============================================
// MINIMAX ALGORITHM (Impossible AI)
// ============================================
function minimaxMove() {
  let bestScore = -Infinity;
  let bestMove = -1;

  for (let i = 0; i < 9; i++) {
    if (gameBoard[i] === "") {
      gameBoard[i] = "O";
      let score = minimax(gameBoard, 0, false);
      gameBoard[i] = "";

      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
  }

  return bestMove;
}

function minimax(board, depth, isMaximizing) {
  const result = checkWinner(board);

  if (result !== null) {
    if (result === "O") return 10 - depth;
    if (result === "X") return depth - 10;
    return 0;
  }

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "O";
        let score = minimax(board, depth + 1, false);
        board[i] = "";
        bestScore = Math.max(score, bestScore);
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "X";
        let score = minimax(board, depth + 1, true);
        board[i] = "";
        bestScore = Math.min(score, bestScore);
      }
    }
    return bestScore;
  }
}

function checkWinner(board) {
  for (let condition of winningConditions) {
    const [a, b, c] = condition;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }

  if (!board.includes("")) return "draw";
  return null;
}

// ============================================
// UNDO MOVE
// ============================================
function undoMove() {
  if (moveHistory.length < 2 || !gameActive) return;

  // Undo computer's last move
  const computerMove = moveHistory.pop();
  gameBoard[computerMove.index] = "";
  cells[computerMove.index].textContent = "";
  cells[computerMove.index].classList.remove("taken", "x", "o");

  // Undo player's last move
  const playerMove = moveHistory.pop();
  gameBoard[playerMove.index] = "";
  cells[playerMove.index].textContent = "";
  cells[playerMove.index].classList.remove("taken", "x", "o");

  moveCount -= 2;
  updateMoveCount();
  updateHistory();
  currentPlayer = "X";
  turnText.textContent = "Your Turn";

  if (moveHistory.length === 0) {
    undoBtn.disabled = true;
  }
}

// ============================================
// SHOW HINT
// ============================================
function showHint() {
  if (!gameActive || currentPlayer === "O") return;

  cells.forEach((cell) => cell.classList.remove("hint-cell"));

  let hintMove = -1;

  // Find best move for player
  hintMove = findWinningMove("X");
  if (hintMove === -1) {
    hintMove = findWinningMove("O");
  }
  if (hintMove === -1 && gameBoard[4] === "") {
    hintMove = 4;
  }
  if (hintMove === -1) {
    const corners = [0, 2, 6, 8].filter((i) => gameBoard[i] === "");
    if (corners.length > 0) hintMove = corners[0];
  }
  if (hintMove === -1) {
    hintMove = getRandomMove();
  }

  if (hintMove !== -1) {
    cells[hintMove].classList.add("hint-cell");
    setTimeout(() => {
      cells[hintMove].classList.remove("hint-cell");
    }, 2000);
  }
}

// ============================================
// UPDATE MOVE COUNT
// ============================================
function updateMoveCount() {
  moveCountDisplay.textContent = `Move: ${moveCount}`;
}

// ============================================
// UPDATE HISTORY
// ============================================
function updateHistory() {
  if (moveHistory.length === 0) {
    historyList.innerHTML = '<p class="no-moves">No moves yet</p>';
  } else {
    historyList.innerHTML = moveHistory
      .map((move, index) => {
        const player = move.player === "X" ? "You" : "AI";
        const position = getPositionName(move.index);
        return `<div class="history-item">${
          index + 1
        }. ${player} → ${position}</div>`;
      })
      .join("");
  }
}

function getPositionName(index) {
  const positions = [
    "Top Left",
    "Top Center",
    "Top Right",
    "Middle Left",
    "Center",
    "Middle Right",
    "Bottom Left",
    "Bottom Center",
    "Bottom Right",
  ];
  return positions[index];
}

// ============================================
// RESTART GAME
// ============================================
function restartGame() {
  initializeGame();
}

// ============================================
// START ON PAGE LOAD
// ============================================
window.addEventListener("load", () => {
  settingsPanel.style.display = "flex";
  gameContainer.style.display = "none";
});
