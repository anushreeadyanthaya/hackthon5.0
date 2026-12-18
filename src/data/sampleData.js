/**
 * Static platform configuration: challenges catalog, project skill presets,
 * and standard student profile options. No fake or sample users.
 */

export const CHALLENGES_CATALOG = [
  {
    id: 'ch-profile',
    title: 'Complete Your Student Profile',
    category: 'Onboarding',
    description: 'Fill in your college, skills, interests, preferred role, and availability.',
    points: 30,
    type: 'auto',
    target: 100,
    unit: '% complete',
  },
  {
    id: 'ch-connect',
    title: 'Cross-College Connector',
    category: 'Networking',
    description: 'Send at least 1 connection request or connect with a student teammate.',
    points: 30,
    type: 'auto',
    target: 1,
    unit: 'connection',
  },
  {
    id: 'ch-skill-gap',
    title: 'Run a Skill Gap Audit',
    category: 'Planning',
    description: 'Analyze required project skills against your profile or team in Skill Gap Analysis.',
    points: 30,
    type: 'auto',
    target: 1,
    unit: 'audit',
  },
  {
    id: 'ch-team',
    title: 'Launch or Join a Project Team',
    category: 'Teamwork',
    description: 'Create a new student team or accept an invitation to join one.',
    points: 30,
    type: 'auto',
    target: 1,
    unit: 'team',
  },
  {
    id: 'ch-tasks',
    title: 'Milestone Finisher',
    category: 'Execution',
    description: 'Mark at least 2 team tasks as Completed in Tasks & Milestones.',
    points: 30,
    type: 'auto',
    target: 2,
    unit: 'tasks',
  },
  {
    id: 'ch-peer-review',
    title: 'Peer Feedback Sprint',
    category: 'Skill Building',
    description: 'Review a teammate’s architecture, design, or pitch deck and share constructive notes.',
    points: 30,
    type: 'manual',
    target: 1,
    unit: 'sprint',
  },
  {
    id: 'ch-learn-skill',
    title: 'Learn and Log a New Skill',
    category: 'Skill Building',
    description: 'Practice a new tool or framework for your project and record it in your growth log.',
    points: 30,
    type: 'manual',
    target: 1,
    unit: 'skill logged',
  },
];

export const PROJECT_TEMPLATES = [
  {
    name: 'AI Web Application',
    skills: ['React', 'Python', 'FastAPI', 'UI/UX Design', 'PostgreSQL'],
  },
  {
    name: 'Mobile Campus App',
    skills: ['React Native', 'Node.js', 'Firebase', 'UI/UX Design', 'Testing'],
  },
  {
    name: 'Data & Analytics Dashboard',
    skills: ['Python', 'SQL', 'Data Analysis', 'React', 'Data Visualization'],
  },
];

export const ROLE_OPTIONS = [
  'Frontend Developer',
  'Backend Developer',
  'Full-Stack Developer',
  'UI/UX Designer',
  'AI/ML Engineer',
  'Data Analyst',
  'Mobile Developer',
  'Product Manager',
];

export const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'];
export const EXPERIENCE_OPTIONS = ['Beginner', 'Intermediate', 'Advanced'];
export const AVAILABILITY_OPTIONS = ['Weekdays', 'Evenings', 'Weekends', 'Flexible'];
