export const site = {
  name: 'Tiffany',
  greeting: ["Hello,", "I'm Tiffany"],
  description:
    "I'm currently studying cs & math at Johns Hopkins while working on research and full-stack projects. Outside of academics/school, I love art, journaling, traveling, and trying new restaurants!",
  github: 'https://github.com/t1ffnyw',
  linkedin: 'https://www.linkedin.com/in/tiffany-wei109/',
};
export const SECTIONS = [
  { id: 'projects', title: 'Projects' },
  { id: 'personal', title: 'Personal' },
  { id: 'taking-in', title: 'Taking in' },
] as const;
export type SectionId = (typeof SECTIONS)[number]['id'];
