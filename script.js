// Loja e shahut me 2 lojtarë, lëvizje bazike, ngrënie, rifillim, dhe shfaqje e gurëve të ngrënë.
// Tani përfshin: zbulim të shahit, lëvizje ligjore (nuk lejohet të mbetet mbreti në shah), dhe mbyllje loje me shah-mat.

var boardElement = document.getElementById('board');
var capturedByWhite = document.getElementById('capturedByWhite');
var capturedByBlack = document.getElementById('capturedByBlack');
var turnIndicator = document.getElementById('turnIndicator');
var restartBtn = document.getElementById('restartBtn');

// Përdorim Unicode për gurët
var WHITE = 'w';
var BLACK = 'b';
var PIECES = {
  w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' },
  b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' }
};

// Gjendja e lojës
var state = {
  turn: WHITE,
  board: [], // 8x8
  selected: null, // {row, col}
  moves: [], // lëvizjet e mundshme për katrorin e zgjedhur
  capturedByWhite: [],
  capturedByBlack: [],
  gameOver: false,
  winner: null // 'w' ose 'b'
};

// Inicializimi i tabelës në renditje standarde
function createInitialBoard() {
  const b = [];
  for (let r = 0; r < 8; r++) {
    b[r] = [];
    for (let c = 0; c < 8; c++) {
      b[r][c] = null;
    }
  }
  // Rreshti i zi i prapëm
  b[0][0] = { c: BLACK, t: 'R' }; b[0][1] = { c: BLACK, t: 'N' }; b[0][2] = { c: BLACK, t: 'B' }; b[0][3] = { c: BLACK, t: 'Q' };
  b[0][4] = { c: BLACK, t: 'K' }; b[0][5] = { c: BLACK, t: 'B' }; b[0][6] = { c: BLACK, t: 'N' }; b[0][7] = { c: BLACK, t: 'R' };
  // Pionët e zinj
  for (let c = 0; c < 8; c++) { b[1][c] = { c: BLACK, t: 'P' }; }
  // Pionët e bardhë
  for (let c = 0; c < 8; c++) { b[6][c] = { c: WHITE, t: 'P' }; }
  // Rreshti i bardhë i prapëm
  b[7][0] = { c: WHITE, t: 'R' }; b[7][1] = { c: WHITE, t: 'N' }; b[7][2] = { c: WHITE, t: 'B' }; b[7][3] = { c: WHITE, t: 'Q' };
  b[7][4] = { c: WHITE, t: 'K' }; b[7][5] = { c: WHITE, t: 'B' }; b[7][6] = { c: WHITE, t: 'N' }; b[7][7] = { c: WHITE, t: 'R' };
  return b;
}

function resetGame() {
  state.turn = WHITE;
  state.board = createInitialBoard();
  state.selected = null;
  state.moves = [];
  state.capturedByWhite = [];
  state.capturedByBlack = [];
  state.gameOver = false;
  state.winner = null;
  render();
}

// Kthim i vizualizimit për guren
function renderPiece(piece) {
  if (!piece) return '';
  return PIECES[piece.c][piece.t];
}

// Render i tabelës dhe paneleve
function render() {
  if (!boardElement) return;
  boardElement.innerHTML = '';

  // Sinjalizimi i radhës
  if (turnIndicator) {
    if (state.gameOver) {
      var fituesi = 'Lojtari 2 (i zi)';
      if (state.winner === WHITE) { fituesi = 'Lojtari 1 (i bardhë)'; }
      turnIndicator.textContent = 'Mbaroi loja — Fitues: ' + fituesi;
    } else {
      turnIndicator.textContent = state.turn === WHITE ? 'Lojtari 1 (i bardhë)' : 'Lojtari 2 (i zi)';
    }
    turnIndicator.classList.toggle('white', state.turn === WHITE && !state.gameOver);
    turnIndicator.classList.toggle('black', state.turn === BLACK && !state.gameOver);
  }

  // Render i kapjeve
  if (capturedByWhite) {
    capturedByWhite.innerHTML = '';
    for (let i = 0; i < state.capturedByWhite.length; i++) {
      const p = state.capturedByWhite[i];
      const el = document.createElement('div');
      el.className = 'cap';
      el.textContent = renderPiece(p);
      capturedByWhite.appendChild(el);
    }
  }
  if (capturedByBlack) {
    capturedByBlack.innerHTML = '';
    for (let i = 0; i < state.capturedByBlack.length; i++) {
      const p = state.capturedByBlack[i];
      const el = document.createElement('div');
      el.className = 'cap';
      el.textContent = renderPiece(p);
      capturedByBlack.appendChild(el);
    }
  }

  // Për të theksuar shah-un tek mbretërit
  var whiteInCheck = inCheck(state.board, WHITE);
  var blackInCheck = inCheck(state.board, BLACK);

  // Tabela 8x8, rreshti 0 është lart (i zi), rreshti 7 poshtë (i bardhë)
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      var square = document.createElement('div');
      square.className = 'square ' + ((row + col) % 2 === 0 ? 'light' : 'dark');
      square.dataset.row = String(row);
      square.dataset.col = String(col);

      if (state.selected && state.selected.row === row && state.selected.col === col) {
        square.classList.add('highlight');
      }
      // Thekso lëvizjet e mundshme me loop të thjeshtë
      let canMoveHere = false;
      for (let i = 0; i < state.moves.length; i++) {
        const m = state.moves[i];
        if (m.row === row && m.col === col) { canMoveHere = true; break; }
      }
      if (canMoveHere) { square.classList.add('highlight'); }

      var piece = state.board[row][col];
      if (piece) {
        var pieceEl = document.createElement('div');
        pieceEl.className = 'piece';
        pieceEl.textContent = renderPiece(piece);
        square.appendChild(pieceEl);

        // Shenjo mbretin që është në shah
        if (piece.t === 'K') {
          if ((piece.c === WHITE && whiteInCheck) || (piece.c === BLACK && blackInCheck)) {
            square.classList.add('check');
          }
        }
      }

      square.addEventListener('click', onSquareClick);
      boardElement.appendChild(square);
    }
  }
}

// Llogarit lëvizjet e mundshme (rregulla të thjeshtuara)
function getMoves(row, col) {
  const moves = [];
  const piece = state.board[row][col];
  if (!piece) return moves;
  const color = piece.c;
  const forward = color === WHITE ? -1 : 1; // drejtimi i pionit

  function inside(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
  function empty(r, c) { return inside(r, c) && state.board[r][c] === null; }
  function enemy(r, c) { return inside(r, c) && state.board[r][c] && state.board[r][c].c !== color; }

  switch (piece.t) {
    case 'P': {
      const startRow = color === WHITE ? 6 : 1;
      if (empty(row + forward, col)) moves.push({ row: row + forward, col });
      if (row === startRow && empty(row + forward, col) && empty(row + 2 * forward, col)) {
        moves.push({ row: row + 2 * forward, col });
      }
      if (enemy(row + forward, col - 1)) moves.push({ row: row + forward, col: col - 1 });
      if (enemy(row + forward, col + 1)) moves.push({ row: row + forward, col: col + 1 });
      break;
    }
    case 'R': {
      lineMoves(1, 0); lineMoves(-1, 0); lineMoves(0, 1); lineMoves(0, -1);
      break;
    }
    case 'B': {
      lineMoves(1, 1); lineMoves(1, -1); lineMoves(-1, 1); lineMoves(-1, -1);
      break;
    }
    case 'Q': {
      lineMoves(1, 0); lineMoves(-1, 0); lineMoves(0, 1); lineMoves(0, -1);
      lineMoves(1, 1); lineMoves(1, -1); lineMoves(-1, 1); lineMoves(-1, -1);
      break;
    }
    case 'N': {
      const deltas = [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
      for (let i = 0; i < deltas.length; i++) {
        const dr = deltas[i][0];
        const dc = deltas[i][1];
        const r = row + dr;
        const c = col + dc;
        if (!inside(r, c)) { continue; }
        if (empty(r, c) || enemy(r, c)) { moves.push({ row: r, col: c }); }
      }
      break;
    }
    case 'K': {
      for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          var r = row + dr, c = col + dc;
          if (!inside(r, c)) continue;
          if (empty(r, c) || enemy(r, c)) moves.push({ row: r, col: c });
        }
      }
      break;
    }
  }

  function lineMoves(dr, dc) {
    let r = row + dr, c = col + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      if (state.board[r][c] === null) {
        moves.push({ row: r, col: c });
      } else {
        if (state.board[r][c].c !== color) moves.push({ row: r, col: c });
        break;
      }
      r += dr; c += dc;
    }
  }

  return moves;
}

// Variante e getMoves që punon me një tabelë të dhënë
function getMovesForBoard(b, row, col) {
  const moves = [];
  const piece = b[row][col];
  if (!piece) return moves;
  const color = piece.c;
  const forward = color === WHITE ? -1 : 1;
  function inside(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
  function empty(r, c) { return inside(r, c) && b[r][c] === null; }
  function enemy(r, c) { return inside(r, c) && b[r][c] && b[r][c].c !== color; }
  function lineMoves(dr, dc) {
    let r = row + dr, c = col + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      if (b[r][c] === null) moves.push({ row: r, col: c });
      else { if (b[r][c].c !== color) moves.push({ row: r, col: c }); break; }
      r += dr; c += dc;
    }
  }
  switch (piece.t) {
    case 'P': {
      const startRow = color === WHITE ? 6 : 1;
      if (empty(row + forward, col)) moves.push({ row: row + forward, col });
      if (row === startRow && empty(row + forward, col) && empty(row + 2 * forward, col)) {
        moves.push({ row: row + 2 * forward, col });
      }
      if (enemy(row + forward, col - 1)) moves.push({ row: row + forward, col: col - 1 });
      if (enemy(row + forward, col + 1)) moves.push({ row: row + forward, col: col + 1 });
      break;
    }
    case 'R': { lineMoves(1, 0); lineMoves(-1, 0); lineMoves(0, 1); lineMoves(0, -1); break; }
    case 'B': { lineMoves(1, 1); lineMoves(1, -1); lineMoves(-1, 1); lineMoves(-1, -1); break; }
    case 'Q': {
      lineMoves(1, 0); lineMoves(-1, 0); lineMoves(0, 1); lineMoves(0, -1);
      lineMoves(1, 1); lineMoves(1, -1); lineMoves(-1, 1); lineMoves(-1, -1); break;
    }
    case 'N': {
      const deltas = [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
      for (let i = 0; i < deltas.length; i++) {
        const dr = deltas[i][0];
        const dc = deltas[i][1];
        const r = row + dr;
        const c = col + dc;
        if (!inside(r, c)) { continue; }
        if (empty(r, c) || enemy(r, c)) { moves.push({ row: r, col: c }); }
      }
      break;
    }
    case 'K': {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const r = row + dr, c = col + dc;
          if (!inside(r, c)) continue;
          if (empty(r, c) || enemy(r, c)) moves.push({ row: r, col: c });
        }
      }
      break;
    }
  }
  return moves;
}

function cloneBoard(b) {
  const copy = [];
  for (let r = 0; r < 8; r++) {
    copy[r] = [];
    for (let c = 0; c < 8; c++) {
      const cell = b[r][c];
      if (cell) { copy[r][c] = { c: cell.c, t: cell.t }; }
      else { copy[r][c] = null; }
    }
  }
  return copy;
}

function makeMoveOnBoard(b, fromRow, fromCol, toRow, toCol) {
  const newB = cloneBoard(b);
  const piece = newB[fromRow][fromCol];
  newB[toRow][toCol] = piece;
  newB[fromRow][fromCol] = null;
  // Promovim i thjeshtë në simulim (përputhur me lojën): bëhet Mbretëreshë
  if (piece && piece.t === 'P' && (toRow === 0 || toRow === 7)) piece.t = 'Q';
  return newB;
}

function findKing(b, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = b[r][c];
      if (cell && cell.c === color && cell.t === 'K') return { r, c };
    }
  }
  return null;
}

function isSquareAttacked(b, row, col, byColor) {
  // Sulme nga pionët
  const pr1 = row + (byColor === WHITE ? 1 : -1); // sepse po kërkojmë pioni që godet këtë katror
  if (pr1 >= 0 && pr1 < 8) {
    for (const dc of [-1, 1]) {
      const pc = col + dc;
      if (pc >= 0 && pc < 8) {
        const p = b[pr1][pc];
        if (p && p.c === byColor && p.t === 'P') return true;
      }
    }
  }
  // Kalorësit
  const knights = [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
  for (const [dr, dc] of knights) {
    const r = row + dr, c = col + dc;
    if (r>=0&&r<8&&c>=0&&c<8) {
      const p = b[r][c];
      if (p && p.c === byColor && p.t === 'N') return true;
    }
  }
  // Mbretërit pranë
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr===0&&dc===0) continue;
      const r = row + dr, c = col + dc;
      if (r>=0&&r<8&&c>=0&&c<8) {
        const p = b[r][c];
        if (p && p.c === byColor && p.t === 'K') return true;
      }
    }
  }
  // Vija: top/mbretëreshë
  const lines = [[1,0],[-1,0],[0,1],[0,-1]];
  for (const [dr, dc] of lines) {
    let r = row + dr, c = col + dc;
    while (r>=0&&r<8&&c>=0&&c<8) {
      const p = b[r][c];
      if (p) { if (p.c===byColor && (p.t==='R' || p.t==='Q')) return true; break; }
      r += dr; c += dc;
    }
  }
  // Diagonalet: oficer/mbretëreshë
  const diags = [[1,1],[1,-1],[-1,1],[-1,-1]];
  for (const [dr, dc] of diags) {
    let r = row + dr, c = col + dc;
    while (r>=0&&r<8&&c>=0&&c<8) {
      const p = b[r][c];
      if (p) { if (p.c===byColor && (p.t==='B' || p.t==='Q')) return true; break; }
      r += dr; c += dc;
    }
  }
  return false;
}

function inCheck(b, color) {
  const k = findKing(b, color);
  if (!k) return false; // nëse mbreti mungon (s'ka pse), mos raportoj shah
  const enemyColor = color === WHITE ? BLACK : WHITE;
  return isSquareAttacked(b, k.r, k.c, enemyColor);
}

function getLegalMovesOnBoard(b, row, col) {
  const piece = b[row][col];
  if (!piece) return [];
  const color = piece.c;
  const pseudo = getMovesForBoard(b, row, col);
  const legal = [];
  for (let i = 0; i < pseudo.length; i++) {
    const m = pseudo[i];
    const nb = makeMoveOnBoard(b, row, col, m.row, m.col);
    if (!inCheck(nb, color)) { legal.push(m); }
  }
  return legal;
}

function hasAnyLegalMoves(b, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = b[r][c];
      if (cell && cell.c === color) {
        const legal = getLegalMovesOnBoard(b, r, c);
        if (legal.length) return true;
      }
    }
  }
  return false;
}

function isCheckmate(b, color) {
  return inCheck(b, color) && !hasAnyLegalMoves(b, color);
}

function onSquareClick(e) {
  if (state.gameOver) return;
  const square = e.currentTarget;
  const row = Number(square.dataset.row);
  const col = Number(square.dataset.col);
  const clickedPiece = state.board[row][col];

  // Nëse kemi zgjedhur një katror dhe klikojmë një lëvizje të vlefshme → lëviz
  if (state.selected) {
    let isValid = false;
    for (let i = 0; i < state.moves.length; i++) {
      const m = state.moves[i];
      if (m.row === row && m.col === col) { isValid = true; break; }
    }
    if (isValid) { moveSelectedTo(row, col); return; }
  }

  // Përzgjedhje e re vetëm nëse është radha e atij ngjyre
  if (clickedPiece && clickedPiece.c === state.turn) {
    state.selected = { row, col };
    // Vetëm lëvizje që e lënë mbretin të sigurt
    state.moves = getLegalMovesOnBoard(state.board, row, col);
  } else {
    // klikim bosh ose armik pa përzgjedhje → pastro
    state.selected = null;
    state.moves = [];
  }

  render();
}

function moveSelectedTo(targetRow, targetCol) {
  const fromRow = state.selected.row;
  const fromCol = state.selected.col;
  const piece = state.board[fromRow][fromCol];
  const target = state.board[targetRow][targetCol];

  // Kapje
  if (target) {
    if (piece.c === WHITE) state.capturedByWhite.push(target);
    else state.capturedByBlack.push(target);
  }

  // Lëvizje e thjeshtë
  state.board[targetRow][targetCol] = piece;
  state.board[fromRow][fromCol] = null;

  // Promovim i thjeshtë i pionit: në skajin e kundërt bëhet Mbretëreshë
  if (piece.t === 'P' && (targetRow === 0 || targetRow === 7)) {
    piece.t = 'Q';
  }

  // Pastro përzgjedhjen dhe ndërro radhën
  state.selected = null;
  state.moves = [];
  if (state.turn === WHITE) { state.turn = BLACK; } else { state.turn = WHITE; }

  // Pas lëvizjes, kontrollo nëse kundërshtari është në shah-mat
  const current = state.turn; // tani është radha e kundërshtarit
  if (isCheckmate(state.board, current)) {
    state.gameOver = true;
    if (current === WHITE) { state.winner = BLACK; } else { state.winner = WHITE; }
    render();
    var winnerText = 'i zi';
    if (state.winner === WHITE) { winnerText = 'i bardhë'; }
    var msg = 'Shah Mat! Fitues: ' + winnerText;
    setTimeout(function () { alert(msg); }, 50);
    return;
  }

  // Nëse nuk ka lëvizje për kundërshtarin, por nuk është në shah → remizë (opsionale)
  if (!hasAnyLegalMoves(state.board, current) && !inCheck(state.board, current)) {
    state.gameOver = true;
    state.winner = null;
    render();
    setTimeout(function () { alert('Remizë (stalemate). Loja mbaron pa fitues.'); }, 50);
    return;
  }
  render();
}

// Ngjarjet
if (restartBtn) restartBtn.addEventListener('click', resetGame);

// Start
if (boardElement) {
  resetGame();
}


