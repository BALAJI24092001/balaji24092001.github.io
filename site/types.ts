export type Section = 'blog' | 'notes';
export interface TocItem { id: string; label: string; level: number }
export interface Post {
  title: string; summary: string; date: string; minutes: number;
  section: Section; slug: string; url: string; toc: TocItem[]; html: string;
}
export type PostLink = Omit<Post, 'html' | 'toc'>;

export interface Profile {
  name: string; short: string; role: string; location: string; email: string; resume: string;
  headline: string; intro: string; about: string[]; focus: string[];
  gate_2025: {ST: number; DA: number};
  experience: {company: string; role: string; period: string; location: string; points: string[]; tags: string[]}[];
  projects: {title: string; subtitle: string; year: string; metric: string; points: string[]; tags: string[]}[];
  education: {school: string; degree: string; period: string; note: string}[];
  skills: {group: string; items: string[]}[];
  achievements: {title: string; detail: string}[];
  social: {name: string; url: string}[];
}

interface Common { path: string; title: string; description: string; profile: Profile }
export type Page = Common & (
  | {kind: 'home'; posts: PostLink[]; notes: PostLink[]}
  | {kind: 'list'; section: Section; posts: PostLink[]}
  | {kind: 'post'; section: Section; post: PostLink; toc: TocItem[]; html: string; newer?: PostLink; older?: PostLink}
  | {kind: 'missing'}
);
