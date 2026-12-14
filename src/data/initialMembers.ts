import { STARTING_CREDITS } from '../config/appConfig';
import type { Member } from '../types';

export const INITIAL_MEMBERS: Member[] = [
  {
    id: 'mem-rahul',
    name: 'Rahul Sharma',
    avatar: 'RS',
    role: 'CS Junior · Programming Enthusiast',
    bio: 'Builds Python automation tools, solves DSA challenges, and mentors beginners in clean coding.',
    startingCredits: STARTING_CREDITS,
  },
  {
    id: 'mem-priya',
    name: 'Priya Verma',
    avatar: 'PV',
    role: 'Product Design · UI/UX Designer',
    bio: 'Designs accessible web interfaces in Figma, Tailwind design systems, and interactive prototypes.',
    startingCredits: STARTING_CREDITS,
  },
  {
    id: 'mem-arjun',
    name: 'Arjun Singh',
    avatar: 'AS',
    role: 'Applied Math · Quantitative Mentor',
    bio: 'Makes linear algebra, calculus, and statistical probability intuitive through visual intuition.',
    startingCredits: STARTING_CREDITS,
  },
  {
    id: 'mem-ananya',
    name: 'Ananya Gupta',
    avatar: 'AG',
    role: 'Linguistics · Language & Speaking Coach',
    bio: 'Teaches conversational French, public speaking frameworks, and structured pitch storytelling.',
    startingCredits: STARTING_CREDITS,
  },
  {
    id: 'mem-rohan',
    name: 'Rohan Mehta',
    avatar: 'RM',
    role: 'Acoustic Music · Visual Storyteller',
    bio: 'Plays fingerstyle acoustic guitar, composes lo-fi tracks, and shoots portrait photography.',
    startingCredits: STARTING_CREDITS,
  },
];
