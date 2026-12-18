# Atrymix Games

A browser-based arcade collection with 23 independently selectable game modes, built as a static HTML/CSS/JavaScript website.

## Run locally

Open `index.html` in a modern browser. There is no build step or external runtime dependency.

## Games

| ID | Game |
|---|---|
| AGT | Tetris |
| AGS | Snake |
| AGP | Pong |
| AGB | Breakout |
| AGI | Space Invaders |
| AGM | Music Keys |
| AGF | Frogger |
| AGA | Asteroids |
| AGC | Connect Four |
| AG2 | 2048 |
| AGMZ | Minesweeper |
| AGJ | Jumper |
| AGD | Rhythm Dash |
| AGR | Racing |
| AGH | Air Hockey |
| AGW | Whack-a-Mole |
| AGN | Pinball |
| AGX | Bubble Shooter |
| AGG | Golf |
| AGK | Memory |
| AGQ | Sokoban |
| AGY | Lights Out |
| AGZ | Mahjong |

## Platform features

- Game library with search, category filters, sorting, favorites and recently played order.
- Home dashboard with featured, recent and popular games.
- Shared start, pause, resume, restart and results flow.
- Keyboard controls and touch controls where supported; local two-player modes are available in Pong and Air Hockey.
- Local personal records, round history, elapsed-time tracking, profile name and settings.
- Generated sound effects can be switched on or off.

## Data and online features

Favorites, play history, personal records, round results and the player name are stored in the browser's local storage on the current device.

The leaderboard is a **personal, local leaderboard**. There is no online account system, global leaderboard, cloud synchronization or network multiplayer service in this version. Scores are not submitted to or verified by a server.

## Status

This is an actively developed arcade project. GitHub Actions checks JavaScript syntax, the 23-game catalogue, and runs Chromium browser tests at desktop (1365×900) and mobile (390×844) viewports. The browser suite opens, starts, pauses, resumes and closes all 23 games, and exercises selected gameplay paths in Tetris, Jumper, Pong, Air Hockey, 2048, Connect Four, Minesweeper, Sokoban, Mahjong, Lights Out, Music Keys, Bubble Shooter and Whack-a-Mole. These automated checks do not replace full manual testing on physical phones, tablets and different browsers; the remaining game mechanics continue to be refined.
