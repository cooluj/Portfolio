# Pinterest tunnel reference downloads (manifest)

Downloaded by Muse Dec 13, 2026 at Ujjawal's request, for Claude, so Claude
does not have to fetch them. Reference/inspiration only: these are third-party
GIFs/stills from Pinterest. Do NOT embed them on the live site or in `public/`.
The tunnel personal panels use original generated loops per the slot contract
in `WORKING.md`.

## Binary push blocker

The 14 binary files (about 58 MB total) could not be pushed through Muse's
GitHub connector: its snapshot push accepts UTF-8 text only (16 MiB cap), and
`push_files` / `create_or_update_file` content is a plain string that must not
be base64-encoded. There is also no git push credential on Muse's machine.
Renamed copies live on Muse's machine at `~/workspace/portfolio-pins/files/`.
To get them into this folder, a session with real git credentials (Ujjawal or
Claude) needs to add them here.

## Files (renamed)

Ujjawal's pins:
- `moon-clouds-anime.gif` - https://pin.it/6krZ8Eplz - GIF 498x281, 8.5 MB
- `night-sky-shooting-star.jpg` - https://pin.it/79DGvqDRk - bytes are GIF 496x748 despite .jpg name, 180 KB
- `pixel-purple-car-night.gif` - https://pin.it/5Ff67JO4l - GIF 500x282, 8.4 MB
- `stellar-visions-earth-limb.jpg` - https://pin.it/7qRt7pF0G - JPEG 720x960, 51 KB
- `blade-runner-2049-orange-k.gif` - https://pin.it/5CgZqJHc8 - GIF 540x350, 6.9 MB
- `freeway-downtown-light-trails.gif` - https://pin.it/lNqdveJnl - GIF 499x750, 550 KB
- `rural-sunset-drive.gif` - https://pin.it/3OkvQ64K2 - GIF 474x355, 948 KB

Muse's picks for the six slots:
- `interstellar-gargantua.gif` - GIF 500x200, 2.0 MB
- `your-name-comet.gif` - GIF 540x300, 2.5 MB
- `neon-night-drive.gif` - GIF 540x420, 5.6 MB
- `lofi-desk-rain.gif` - GIF 1920x1080, 892 KB
- `wheat-field-golden-hour.gif` - GIF 480x270, 9.6 MB
- `night-waterfront-amsterdam.gif` - GIF 540x304, 1.8 MB
- `la-la-land-city-of-stars.gif` - GIF 480x270, 11 MB
