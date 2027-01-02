# UI Contract: List search behavior

Applies to: Sinking Fund participants, Units list, Drivers list.

1. Each keystroke updates the visible rows in the same interaction; no navigation or server request is made by typing.
2. No "Searching…" text or `aria-busy` is shown in local mode.
3. The input keeps focus and text; Clear empties it, restores all rows, and refocuses the input.
4. The address `q` is updated with `replaceState` (no history entry per keystroke); loading an address with `q` pre-fills and applies it.
5. Enter does not navigate or submit.
6. Sort / filter / archived changes keep `q`.
7. Empty result: message names the text and offers "Clear search".
8. Works at 360 px; the input and Clear button remain touch-sized.
