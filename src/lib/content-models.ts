// Public UI contracts. No Payload relationship IDs or generated CMS types cross this boundary.
export interface ImageModel { id: number; url: string; alt: string; width: number; height: number }
export interface TermModel { id: number; name: string; slug: string }
export interface ProjectCardModel {
  id: number; title: string; slug: string; summary: string; cover: ImageModel | null;
  category: TermModel | null; featured: boolean; stack: string[];
  status: 'active' | 'completed' | 'archived'; githubURL: string | null; demoURL: string | null;
}
export interface PostCardModel {
  id: number; title: string; slug: string; summary: string; cover: ImageModel | null;
  category: TermModel | null; tags: TermModel[]; featured: boolean;
  publishedAt: string | null; createdAt: string;
}
export interface ProfileModel {
  name: string; avatar: ImageModel | null; tagline: string; role: string; bio: string;
  education: string; directions: string[]; skills: string[]; focus: string; interests: string;
  resumeURL: string | null; githubURL: string | null; linkedinURL: string | null; email: string | null;
}
export interface SettingsModel {
  title: string; logo: ImageModel | null; footer: string;
  navigation: { label: string; url: string; id?: string | null }[];
}
export interface ContributionModel { id?: string | null; project: string; summary: string; prURL?: string | null; result?: string | null }
export interface FriendModel { id: number; name: string; url: string; summary: string; logo: ImageModel | null }
// Lexical is the existing content format, not a second content store.
export interface RichDocument {
  root: {
    type: string; version: number;
    children: { type: string; version: number; [key: string]: unknown }[];
    direction: 'ltr' | 'rtl' | null; format: 'left' | 'start' | 'center' | 'right' | 'end' | 'justify' | '';
    indent: number;
  };
  [key: string]: unknown;
}
export interface ArticleModel extends PostCardModel {
  body: RichDocument; status: 'draft' | 'published';
  relatedPosts: { id: number; slug: string; title: string }[];
  relatedProjects: { id: number; slug: string; title: string }[];
}
