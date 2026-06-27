(function(){
  const WIN_LINES = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  const CELL_CENTERS = [
    [50,50],[150,50],[250,50],
    [50,150],[150,150],[250,150],
    [50,250],[150,250],[250,250]
  ];

  const CONFETTI_EMOJI = ['🎉','⭐','🎈','✨','🥳'];

  // --- Sound effects (Web Audio API, no external files) ---
  let audioCtx = null;
  function getAudioCtx(){
    if(!audioCtx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if(AC) audioCtx = new AC();
    }
    if(audioCtx && audioCtx.state === 'suspended'){
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, startTime, gainPeak){
    const ctx = getAudioCtx();
    if(!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    const t0 = ctx.currentTime + (startTime || 0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.18, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function sfxPlace(player){
    playTone(player === 'X' ? 520 : 440, 0.12, 'triangle', 0, 0.15);
  }
  function sfxClickButton(){
    playTone(660, 0.07, 'square', 0, 0.08);
  }
  function sfxWin(){
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(f, 0.28, 'triangle', i * 0.11, 0.16);
    });
  }
  function sfxDraw(){
    [392, 349.23].forEach((f, i) => playTone(f, 0.3, 'sine', i * 0.14, 0.12));
  }

  const gridEl = document.getElementById('grid');
  const boardFrame = document.getElementById('boardFrame');
  const statusLine = document.getElementById('statusLine');
  const winLineEl = document.getElementById('winLine');
  const winLinePath = document.getElementById('winLinePath');
  const confettiBurst = document.getElementById('confettiBurst');
  const newRoundBtn = document.getElementById('newRoundBtn');
  const resetScoreBtn = document.getElementById('resetScoreBtn');
  const modeTwoPlayer = document.getElementById('modeTwoPlayer');
  const modeAI = document.getElementById('modeAI');
  const namePrompt = document.getElementById('namePrompt');
  const nameXInput = document.getElementById('nameXInput');
  const nameOInput = document.getElementById('nameOInput');
  const nameConfirmBtn = document.getElementById('nameConfirmBtn');
  const scoreXEl = document.getElementById('scoreX');
  const scoreOEl = document.getElementById('scoreO');
  const scoreDEl = document.getElementById('scoreD');
  const scoreLabelX = document.getElementById('scoreLabelX');
  const scoreLabelO = document.getElementById('scoreLabelO');

  let board = Array(9).fill(null);
  let current = 'X';
  let gameOver = false;
  let vsAI = false;
  let aiThinking = false;
  let scores = { X:0, O:0, D:0 };
  let playerNames = { X: 'Player X', O: 'Player O' };

  const cells = [];

  function buildGrid(){
    gridEl.innerHTML = '';
    cells.length = 0;
    for(let i=0;i<9;i++){
      const btn = document.createElement('button');
      btn.className = 'cell';
      btn.setAttribute('aria-label', 'Cell ' + (i+1));
      btn.addEventListener('click', () => handleCellClick(i));
      gridEl.appendChild(btn);
      cells.push(btn);
    }
  }

  function markSVG(player){
    if(player === 'X'){
      return `<svg class="mark x pop-anim" viewBox="0 0 100 100"><path d="M22,22 L78,78"/><path d="M78,22 L22,78"/></svg>`;
    }
    return `<svg class="mark o pop-anim" viewBox="0 0 100 100"><circle cx="50" cy="50" r="32"/></svg>`;
  }

  function handleCellClick(i){
    if(gameOver || board[i] || aiThinking) return;
    sfxPlace(current);
    placeMark(i, current);

    const result = checkResult();
    if(result){
      finishGame(result);
      return;
    }

    current = current === 'X' ? 'O' : 'X';
    updateStatus();

    if(vsAI && current === 'O' && !gameOver){
      aiThinking = true;
      updateStatus();
      setTimeout(() => {
        const move = bestAIMove();
        if(move !== -1){
          sfxPlace('O');
          placeMark(move, 'O');
          const r = checkResult();
          if(r){
            finishGame(r);
          } else {
            current = 'X';
          }
        }
        aiThinking = false;
        updateStatus();
      }, 450);
    }
  }

  function placeMark(i, player){
    board[i] = player;
    cells[i].disabled = true;
    cells[i].innerHTML = markSVG(player);
  }

  function checkResult(){
    for(const line of WIN_LINES){
      const [a,b,c] = line;
      if(board[a] && board[a] === board[b] && board[a] === board[c]){
        return { winner: board[a], line };
      }
    }
    if(board.every(v => v !== null)){
      return { winner: null, line: null };
    }
    return null;
  }

  function finishGame(result){
    gameOver = true;
    if(result.winner){
      scores[result.winner]++;
      drawWinLine(result.line);
      dimNonWinning(result.line);
      launchConfetti();
      sfxWin();
      boardFrame.classList.remove('celebrate');
      requestAnimationFrame(() => boardFrame.classList.add('celebrate'));

      const party = '<span class="party-emoji">🎉</span>';
      if(vsAI){
        if(result.winner === 'O'){
          statusLine.innerHTML = `${party} Congratulations, computer wins`;
        } else {
          statusLine.innerHTML = `${party} Congratulations, you win`;
        }
      } else {
        statusLine.innerHTML = `${party} Congratulations ${escapeHTML(playerNames[result.winner])}, you win`;
      }
      statusLine.className = 'status-line ' + (result.winner === 'X' ? 'win-x' : 'win-o');
    } else {
      scores.D++;
      sfxDraw();
      statusLine.textContent = "It's a draw — board's full!";
      statusLine.className = 'status-line draw';
    }
    updateScoreboard();
    newRoundBtn.classList.add('visible');
    cells.forEach(c => c.disabled = true);
  }

  function escapeHTML(str){
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function dimNonWinning(line){
    cells.forEach((c, idx) => {
      if(!line.includes(idx) && board[idx]){
        c.classList.add('dim');
      }
    });
  }

  function drawWinLine(line){
    const [a,,c] = line;
    const [x1,y1] = CELL_CENTERS[a];
    const [x2,y2] = CELL_CENTERS[c];
    const dx = x2 - x1, dy = y2 - y1;
    const ext = 0.28;
    const sx = x1 - dx*ext, sy = y1 - dy*ext;
    const ex = x2 + dx*ext, ey = y2 + dy*ext;
    winLinePath.setAttribute('d', `M ${sx},${sy} L ${ex},${ey}`);
    winLineEl.classList.add('show');
  }

  function launchConfetti(){
    confettiBurst.innerHTML = '';
    confettiBurst.classList.remove('show');
    const count = 14;
    for(let i=0;i<count;i++){
      const span = document.createElement('span');
      span.textContent = CONFETTI_EMOJI[Math.floor(Math.random()*CONFETTI_EMOJI.length)];
      const angle = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random()*90;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 30;
      span.style.setProperty('--dx', dx + 'px');
      span.style.setProperty('--dy', dy + 'px');
      span.style.setProperty('--rot', (Math.random()*360-180) + 'deg');
      span.style.left = (45 + Math.random()*10) + '%';
      span.style.top = (40 + Math.random()*10) + '%';
      span.style.animationDelay = (Math.random()*0.15) + 's';
      confettiBurst.appendChild(span);
    }
    requestAnimationFrame(() => confettiBurst.classList.add('show'));
  }

  function updateStatus(){
    if(gameOver) return;
    if(aiThinking){
      statusLine.innerHTML = `<span class="turn-dot" style="background:var(--o-teal)"></span>Computer is thinking…`;
      statusLine.className = 'status-line';
      return;
    }
    const color = current === 'X' ? 'var(--x-red)' : 'var(--o-teal)';
    let who;
    if(vsAI){
      who = current === 'O' ? 'Computer' : "Your turn";
    } else {
      who = `${escapeHTML(playerNames[current])}'s turn`;
    }
    statusLine.innerHTML = `<span class="turn-dot" style="background:${color}"></span>${who}`;
    statusLine.className = 'status-line';
  }

  function updateScoreboard(){
    scoreXEl.textContent = scores.X;
    scoreOEl.textContent = scores.O;
    scoreDEl.textContent = scores.D;
  }

  function updateScoreLabels(){
    if(vsAI){
      scoreLabelX.textContent = 'You 🏆';
      scoreLabelO.textContent = 'Computer 🤖';
    } else {
      scoreLabelX.textContent = `${playerNames.X} 🏆`;
      scoreLabelO.textContent = `${playerNames.O} 🏆`;
    }
  }

  function newRound(){
    board = Array(9).fill(null);
    current = 'X';
    gameOver = false;
    aiThinking = false;
    boardFrame.classList.remove('celebrate');
    winLineEl.classList.remove('show');
    winLinePath.setAttribute('d','');
    confettiBurst.innerHTML = '';
    confettiBurst.classList.remove('show');
    buildGrid();
    newRoundBtn.classList.remove('visible');
    updateStatus();
  }

  function wipeAll(){
    scores = { X:0, O:0, D:0 };
    updateScoreboard();
    newRound();
  }

  // --- Minimax AI (unbeatable) ---
  function bestAIMove(){
    let bestScore = -Infinity;
    let move = -1;
    for(let i=0;i<9;i++){
      if(!board[i]){
        board[i] = 'O';
        const score = minimax(board, 0, false);
        board[i] = null;
        if(score > bestScore){
          bestScore = score;
          move = i;
        }
      }
    }
    return move;
  }

  function evaluateBoard(b){
    for(const line of WIN_LINES){
      const [a,bb,c] = line;
      if(b[a] && b[a] === b[bb] && b[a] === b[c]){
        return b[a] === 'O' ? 10 : -10;
      }
    }
    return 0;
  }

  function minimax(b, depth, isMaximizing){
    const score = evaluateBoard(b);
    if(score === 10) return score - depth;
    if(score === -10) return score + depth;
    if(b.every(v => v !== null)) return 0;

    if(isMaximizing){
      let best = -Infinity;
      for(let i=0;i<9;i++){
        if(!b[i]){
          b[i] = 'O';
          best = Math.max(best, minimax(b, depth+1, false));
          b[i] = null;
        }
      }
      return best;
    } else {
      let best = Infinity;
      for(let i=0;i<9;i++){
        if(!b[i]){
          b[i] = 'X';
          best = Math.min(best, minimax(b, depth+1, true));
          b[i] = null;
        }
      }
      return best;
    }
  }

  // --- Mode switching ---
  function setMode(isAI){
    vsAI = isAI;
    modeAI.classList.toggle('active', isAI);
    modeTwoPlayer.classList.toggle('active', !isAI);

    if(!isAI){
      namePrompt.classList.add('open');
      nameXInput.focus();
    } else {
      namePrompt.classList.remove('open');
      playerNames = { X: 'Player X', O: 'Player O' };
      updateScoreLabels();
      newRound();
    }
  }

  function confirmNames(){
    const xVal = nameXInput.value.trim();
    const oVal = nameOInput.value.trim();
    playerNames = {
      X: xVal || 'Player X',
      O: oVal || 'Player O'
    };
    namePrompt.classList.remove('open');
    updateScoreLabels();
    newRound();
  }

  modeTwoPlayer.addEventListener('click', () => { sfxClickButton(); setMode(false); });
  modeAI.addEventListener('click', () => { sfxClickButton(); setMode(true); });
  nameConfirmBtn.addEventListener('click', () => { sfxClickButton(); confirmNames(); });
  [nameXInput, nameOInput].forEach(input => {
    input.addEventListener('keydown', (e) => {
      if(e.key === 'Enter') confirmNames();
    });
  });
  newRoundBtn.addEventListener('click', () => { sfxClickButton(); newRound(); });
  resetScoreBtn.addEventListener('click', () => { sfxClickButton(); wipeAll(); });

  buildGrid();
  updateStatus();
  updateScoreboard();
  updateScoreLabels();
})();