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
  note: string;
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
    note: 'Golf. Exhibit A: a course with Mount Fuji behind it.',
    photos: [{ src: 'fuji-golf.webp', cap: 'Fuji' }],
  },
  {
    id: 'climbing', label: 'Climbing', title: 'Rock climbing', tag: 'Play',
    note: 'Rock climbing. The only item in this inventory that needs chalk.',
  },
  {
    id: 'gym', label: 'Gym', title: 'The gym', tag: 'Play',
    note: 'The gym. The least cinematic item in this inventory, and on the list all the same.',
  },
  {
    id: 'anime', label: 'Anime', title: 'Anime', tag: 'Watch',
    note: 'Your Name, A Silent Voice, Attack on Titan, Erased and Suzume, and Makoto Shinkai films in general. Two of those five are his.',
    chips: ['Your Name', 'A Silent Voice', 'Attack on Titan', 'Erased', 'Suzume'],
  },
  {
    id: 'music', label: 'Music', title: 'On repeat', tag: 'Listen',
    note: 'Logic, Tame Impala, Wallows, Twenty One Pilots and Frank Ocean, in no particular order.',
    chips: ['Logic', 'Tame Impala', 'Wallows', 'Twenty One Pilots', 'Frank Ocean'],
    picker: true,
  },
  {
    id: 'lalaland', label: 'La La Land', title: 'La La Land', tag: 'Watch',
    note: 'La La Land. The only musical in this inventory.',
  },
  {
    id: 'cologne', label: 'Cologne', title: 'Colognes', tag: 'Taste',
    note: 'Colognes. The one item on this page a screen cannot deliver.',
  },
  {
    id: 'minecraft', label: 'Minecraft', title: 'Minecraft', tag: 'Play',
    note: 'Minecraft: a design system with exactly one component, the block.',
  },
  {
    id: 'zelda', label: 'Zelda', title: 'The Legend of Zelda', tag: 'Play',
    note: 'The Legend of Zelda. If this menu feels familiar, that is where it comes from.',
  },
  {
    id: 'seattle', label: 'Seattle', title: 'Seattle', tag: 'Places',
    note: 'Seattle, where I live and study: Kerry Park, Lake Union, and Rainier Vista on the UW campus.',
    photos: [
      { src: 'portrait-kerry-park.webp', cap: 'Kerry Park', pos: '60% 30%' },
      { src: 'skyline-night.webp', cap: 'Lake Union' },
      { src: 'rainier-vista.webp', cap: 'Rainier Vista, UW', pos: '50% 85%' },
    ],
  },
  {
    id: 'travel', label: 'Travel', title: 'Further afield', tag: 'Places',
    note: 'Further afield: St. Peter’s Basilica in Rome, and Japan, which you can see in',
    jump: { label: 'See golf', to: 'golf', after: '.' },
    photos: [{ src: 'st-peters.webp', cap: 'St. Peter’s, Rome' }],
  },
  {
    id: 'tunnel', label: 'Tunnel', title: 'The tunnel clips', tag: 'Saves',
    note: 'The clips in the tunnel up top are from my own Pinterest saves. Here is one.',
    clip: {
      src: 'videos/tunnel/pins/moon-clouds.mp4',
      poster: 'videos/tunnel/pins/moon-clouds-poster.webp',
      label: 'Moon behind drifting clouds, a looping clip',
    },
  },
];
