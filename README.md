# Netris

An original falling-block puzzle built with HTML, CSS and JavaScript. To play offline, extract the ZIP and open index.html. To host it, upload the extracted files to a static website directory with index.html at its root. No build step or network dependencies are needed.

Each new game shuffles the starting stack, the piece in play, the reserve and the upcoming pieces. Every set of 14 pieces includes each shape once. Pausing preserves the current game.

## Controls

- Move left or right with the arrow keys. Rotate with Up or Z.
- Down accelerates the fall. Space drops the current piece to the faded landing position.
- C swaps the piece with your reserve once per turn. P pauses or resumes.
- On touchscreens, use the on-screen controls or tap to rotate, drag sideways to move, and swipe down quickly to drop.

## Scoring

A placed piece earns 5 points. Soft dropping earns 1 point per cell and hard dropping earns 2. Clearing n lines in a turn earns (90 × n² + 30 × n) times the current level. Each additional clearing turn in a streak adds 45 points times the level per step in the streak. Endless advances every eight lines. Hard starts with two additional rows, double speed and less time to adjust, and advances every five lines. In Sprint, start with a low two-row stack and clear 20 lines in the shortest time possible. The timer excludes pauses. Each mode tracks its own best result.

## Editing

index.html contains the game layout. style.css handles themes and responsive sizing. pieces.js defines piece shapes, colors and drawing routines. game.js generates the opening board and handles movement, scoring, sound effects, and input. In a browser that permits local storage, Netris keeps the best score and theme and sound choices on that device.

DM Sans and Space Grotesk are bundled with their respective font licenses.
