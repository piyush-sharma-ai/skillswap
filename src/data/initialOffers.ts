import type { Offer } from '../types';

export function createInitialOffers(nowMs: number = Date.now()): Offer[] {
  const createdAt = new Date(nowMs - 7 * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'off-1',
      mentorId: 'mem-rahul',
      title: 'Python Problem Solving & Clean Code',
      description:
        'Master Pythonic patterns, recursion, hash maps, and debugging strategies with live coding exercises.',
      category: 'Programming',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      slotIds: ['slt-1-1', 'slt-1-2', 'slt-1-3', 'slt-1-4', 'slt-1-5'],
      ratings: [
        { id: 'rat-1a', learnerId: 'mem-priya', score: 5, comment: 'Super clear explanations!', createdAt },
        { id: 'rat-1b', learnerId: 'mem-ananya', score: 5, createdAt },
        { id: 'rat-1c', learnerId: 'mem-rohan', score: 4, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-2',
      mentorId: 'mem-priya',
      title: 'React + TypeScript Component Architecture',
      description:
        'Learn how to structure scalable React apps, strict TypeScript props, custom hooks, and state separation.',
      category: 'Web Development',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      slotIds: ['slt-2-1', 'slt-2-2', 'slt-2-3', 'slt-2-4'],
      ratings: [
        { id: 'rat-2a', learnerId: 'mem-rahul', score: 5, createdAt },
        { id: 'rat-2b', learnerId: 'mem-arjun', score: 5, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-3',
      mentorId: 'mem-priya',
      title: 'Figma Auto-Layout & Design Systems',
      description:
        'Build responsive UI cards, reusable component variants, and token-driven color palettes from scratch.',
      category: 'Design',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      slotIds: ['slt-3-1', 'slt-3-2', 'slt-3-3', 'slt-3-4'],
      ratings: [
        { id: 'rat-3a', learnerId: 'mem-ananya', score: 5, createdAt },
        { id: 'rat-3b', learnerId: 'mem-rohan', score: 4, createdAt },
        { id: 'rat-3c', learnerId: 'mem-arjun', score: 5, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-4',
      mentorId: 'mem-arjun',
      title: 'Linear Algebra Visualized for ML',
      description:
        'Understand eigenvalues, matrix transformations, and vector spaces intuitively for machine learning.',
      category: 'Mathematics',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      slotIds: ['slt-4-1', 'slt-4-2', 'slt-4-3'],
      ratings: [
        { id: 'rat-4a', learnerId: 'mem-rahul', score: 5, createdAt },
        { id: 'rat-4b', learnerId: 'mem-priya', score: 4, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-5',
      mentorId: 'mem-arjun',
      title: 'Probability & Bayes Theorem Crash Course',
      description:
        'Solve conditional probability problems step-by-step with real-world exam and interview examples.',
      category: 'Mathematics',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slotIds: ['slt-5-1', 'slt-5-2', 'slt-5-3', 'slt-5-4'],
      ratings: [
        { id: 'rat-5a', learnerId: 'mem-ananya', score: 4, createdAt },
        { id: 'rat-5b', learnerId: 'mem-rohan', score: 5, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-6',
      mentorId: 'mem-ananya',
      title: 'Conversational French for Beginners',
      description:
        'Practice everyday French greetings, pronunciation, cafe dialogues, and essential travel vocabulary.',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slotIds: ['slt-6-1', 'slt-6-2', 'slt-6-3'],
      ratings: [
        { id: 'rat-6a', learnerId: 'mem-priya', score: 5, createdAt },
        { id: 'rat-6b', learnerId: 'mem-rahul', score: 4, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-7',
      mentorId: 'mem-ananya',
      title: 'Public Speaking & Confident Pitching',
      description:
        'Structure compelling 3-minute product demos, tame stage nerves, and master vocal pacing.',
      category: 'Communication',
      level: 'Intermediate',
      duration: 30,
      creditCost: 2,
      slotIds: ['slt-7-1', 'slt-7-2', 'slt-7-3'],
      ratings: [
        { id: 'rat-7a', learnerId: 'mem-arjun', score: 5, createdAt },
        { id: 'rat-7b', learnerId: 'mem-rohan', score: 5, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-8',
      mentorId: 'mem-rahul',
      title: 'Data Structures & Graph Algorithms Deep Dive',
      description:
        'Tackle BFS, DFS, Dijkstra, and dynamic programming patterns used in technical coding rounds.',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      slotIds: ['slt-8-1', 'slt-8-2', 'slt-8-3'],
      ratings: [
        { id: 'rat-8a', learnerId: 'mem-arjun', score: 5, createdAt },
        { id: 'rat-8b', learnerId: 'mem-priya', score: 5, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-9',
      mentorId: 'mem-arjun',
      title: 'Pandas & Exploratory Data Analysis',
      description:
        'Clean messy CSV datasets, aggregate metrics, and uncover visual trends using Python and Pandas.',
      category: 'Data Science',
      level: 'Intermediate',
      duration: 60,
      creditCost: 5,
      slotIds: ['slt-9-1', 'slt-9-2', 'slt-9-3'],
      ratings: [
        { id: 'rat-9a', learnerId: 'mem-rahul', score: 4, createdAt },
        { id: 'rat-9b', learnerId: 'mem-ananya', score: 5, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-10',
      mentorId: 'mem-ananya',
      title: 'Startup Lean Canvas & Product Validation',
      description:
        'Turn rough campus project ideas into testable value propositions, user interviews, and MVP scopes.',
      category: 'Business',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      slotIds: ['slt-10-1', 'slt-10-2', 'slt-10-3'],
      ratings: [
        { id: 'rat-10a', learnerId: 'mem-rahul', score: 4, createdAt },
        { id: 'rat-10b', learnerId: 'mem-priya', score: 4, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-11',
      mentorId: 'mem-rohan',
      title: 'Portrait Photography & Natural Lighting',
      description:
        'Compose balanced frames, work with golden-hour light, and color-grade portraits without expensive gear.',
      category: 'Photography',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slotIds: ['slt-11-1', 'slt-11-2', 'slt-11-3'],
      ratings: [
        { id: 'rat-11a', learnerId: 'mem-priya', score: 5, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-12',
      mentorId: 'mem-rohan',
      title: 'Acoustic Guitar Fingerpicking Essentials',
      description:
        'Learn thumb-independence patterns, clean chord transitions, and play your first acoustic arrangement.',
      category: 'Music',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slotIds: ['slt-12-1'],
      ratings: [
        { id: 'rat-12a', learnerId: 'mem-ananya', score: 5, createdAt },
        { id: 'rat-12b', learnerId: 'mem-rahul', score: 4, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-13',
      mentorId: 'mem-priya',
      title: 'CSS Grid, Flexbox & Responsive Mastery',
      description:
        'Eliminate horizontal overflow forever with fluid layouts, clamp typography, and mobile-first breakpoints.',
      category: 'Web Development',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      slotIds: ['slt-13-1', 'slt-13-2', 'slt-13-3'],
      ratings: [
        { id: 'rat-13a', learnerId: 'mem-rohan', score: 5, createdAt },
        { id: 'rat-13b', learnerId: 'mem-ananya', score: 5, createdAt },
      ],
      createdAt,
    },
    {
      id: 'off-14',
      mentorId: 'mem-rohan',
      title: 'Music Theory & Chord Progressions for Beginners',
      description:
        'Decode scales, intervals, and why certain chord progressions feel uplifting or cinematic.',
      category: 'Music',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      slotIds: ['slt-14-1', 'slt-14-2', 'slt-14-3'],
      ratings: [
        { id: 'rat-14a', learnerId: 'mem-arjun', score: 3, createdAt },
        { id: 'rat-14b', learnerId: 'mem-priya', score: 4, createdAt },
      ],
      createdAt,
    },
  ];
}
