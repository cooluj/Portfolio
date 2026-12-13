/**
 * "Off the clock": the twelve inventory slots in the About section.
 * Every note states only facts from his interests list (relayed by him, Dec 13), the photo captions in
 * home.ts, the resume or CLAUDE.md. Where a line is funny, it is funny about the inventory itself.
 */

export type AboutTag = 'Play' | 'Watch' | 'Listen' | 'Taste' | 'Places' | 'Saves';

export type AboutPhoto = {
  /** Base file name in public/images; -320 and -640 variants exist next to it. */
  src: string;
  /** Short caption, matching home.ts photos. */
  cap: string;
  /** object-position for the 4:3 crop. */
  pos?: string;
};

export type AboutItem = {
  id: string;
  /** Slot label, 10 characters at most so four slots fit across at 390px. */
  label: string;
  title: string;
  tag: AboutTag;
  /** The pane text. Never repeats the title, which sits right above it. */
  note: string;
  /** Replaces label, title and note when the tunnel is not the home hero (the other lab heroes). */
  offTunnel?: { label: string; title: string; note: string };
  /** An inline button after the note that selects another slot. */
  jump?: { label: string; to: string; after: string };
  photos?: AboutPhoto[];
  chips?: string[];
  /** Adds the "Pick one for me" button under the chips. */
  picker?: boolean;
  clip?: { src: string; poster: string; label: string };
};

export const aboutItems: AboutItem[] = [
  {
    id: 'golf', label: 'Golf', title: 'Golf', tag: 'Play',
    note: 'Exhibit A: a course with Mount Fuji behind it.',
    photos: [{ src: 'fuji-golf.webp', cap: 'Fuji' }],
  },
  {
    id: 'climbing', label: 'Climbing', title: 'Rock climbing', tag: 'Play',
    note: 'The only item in this inventory that needs chalk.',
  },
  {
    id: 'gym', label: 'Gym', title: 'The gym', tag: 'Play',
    note: 'Every other slot in here comes with a story. This one comes with reps.',
  },
  {
    id: 'anime', label: 'Anime', title: 'Anime', tag: 'Watch',
    note: 'Makoto Shinkai films, Your Name and Suzume among them, plus A Silent Voice, Attack on Titan and Erased.',
    chips: ['Your Name', 'A Silent Voice', 'Attack on Titan', 'Erased', 'Suzume'],
  },
  {
    id: 'music', label: 'Music', title: 'On repeat', tag: 'Listen',
    note: 'Five artists, in no particular order. Ask the button for one. And one song I keep coming back to: Roi by Videoclub.',
    chips: ['Logic', 'Tame Impala', 'Wallows', 'Twenty One Pilots', 'Frank Ocean'],
    picker: true,
  },
  {
    id: 'lalaland', label: 'La La Land', title: 'La La Land', tag: 'Watch',
    note: 'The only musical in this inventory: a film about chasing the work you love, told in song and color.',
  },
  {
    id: 'cologne', label: 'Cologne', title: 'Colognes', tag: 'Taste',
    note: 'The one item on this page a screen cannot deliver.',
  },
  {
    id: 'minecraft', label: 'Minecraft', title: 'Minecraft', tag: 'Play',
    note: 'A design system with exactly one component, the block.',
  },
  {
    id: 'zelda', label: 'Zelda', title: 'The Legend of Zelda', tag: 'Play',
    note: 'If this menu feels familiar, that is where it comes from.',
  },
  {
    id: 'seattle', label: 'Seattle', title: 'Seattle', tag: 'Places',
    note: 'Where I live and study: Kerry Park, Lake Union, and Rainier Vista on the UW campus.',
    photos: [
      { src: 'portrait-kerry-park.webp', cap: 'Kerry Park', pos: '60% 30%' },
      { src: 'skyline-night.webp', cap: 'Lake Union', pos: '15% 50%' },
      { src: 'rainier-vista.webp', cap: 'Rainier Vista', pos: '50% 85%' },
    ],
  },
  {
    id: 'travel', label: 'Travel', title: 'Further afield', tag: 'Places',
    note: 'St. Peter’s Basilica in Rome, and Mount Fuji, which you met under',
    jump: { label: 'Golf', to: 'golf', after: '.' },
    photos: [{ src: 'st-peters.webp', cap: 'St. Peter’s, Rome' }],
  },
  {
    id: 'tunnel', label: 'Tunnel', title: 'The tunnel clips', tag: 'Saves',
    note: 'Some of the clips in the tunnel up top are from my own Pinterest saves. Here is one.',
    offTunnel: { label: 'Clips', title: 'Saved clips', note: 'Looping clips from my own Pinterest saves. Here is one.' },
    clip: {
      src: 'videos/tunnel/pins/moon-clouds.mp4',
      poster: 'videos/tunnel/pins/moon-clouds-poster.webp',
      label: 'Moon behind drifting clouds, a looping clip',
    },
  },
];

/** The About intro's "Off the clock" line: slot ids from aboutItems, with the words shown for each. */
export const aboutTeaser: { id: string; text: string; chip?: string }[] = [
  { id: 'golf', text: 'golf' },
  { id: 'zelda', text: 'Zelda' },
  { id: 'music', text: 'Frank Ocean', chip: 'Frank Ocean' },
];
