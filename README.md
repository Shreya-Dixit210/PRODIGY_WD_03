Tic-Tac-Toe 🎉

A fun, kid-friendly Tic-Tac-Toe web game with a bold cartoon look, bouncy animations, sound effects, and an unbeatable computer opponent.

🔗 Live Demo

https://playtictactoe-game.netlify.app/

📌 Project Overview

Tic-Tac-Toe is a browser-based web game where users can play the classic game either against another person or against an unbeatable computer opponent — all wrapped in a fun, kid-friendly cartoon visual style.

✨ Features

* Two game modes 
  * 2 Players — enter custom names for Player X and Player O; win messages address players by name
  * Vs Computer — play against an unbeatable AI (minimax algorithm); win/lose messages adjust accordingly
* Score tray — tracks wins for each side plus draws, with dynamic labels (player names or "Computer 🤖")
* Wipe board — resets the score tally without affecting current names/mode
* Next round — quickly starts a new round after a win or draw, keeping the score
* Sound effects — move placement, win chime, draw tone, and button clicks (Web Audio API, no audio files)
* Animations — bouncy mark pop-ins, hover wobble on cells, confetti burst and board wiggle on win, animated winning strike line
* Accessibility — keyboard-focusable cells with visible focus rings, aria-live status updates, and full support for prefers-reduced-motion
* Responsive design — works on both desktop and mobile screen sizes

🛠️ Tech Stack

* HTML5 — page structure and markup
* CSS3 — custom styling, animations, and responsive layout (layered on top of Bootstrap 5 utility classes)
* Bootstrap 5 (via CDN) — layout/spacing utilities (container, d-flex, btn, form-control, etc.)
* JavaScript (Vanilla) — game logic, minimax AI, DOM manipulation, and Web Audio API sound effects
* Google Fonts — "Baloo 2" for the playful, rounded typography
