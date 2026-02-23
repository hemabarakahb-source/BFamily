import { HierarchyPointNode } from 'd3';

export interface FamilyMember {
  id: string;
  name: string;
  arabicName?: string; // Optional Arabic name
  birthDate?: string;
  deathDate?: string;
  bio?: string;
  photoUrl?: string;
  partners?: string[]; // Array of partner names
  children?: FamilyMember[];
  generation?: number;
  phoneNumber?: string;
  socialMedia?: string;
}

export interface TreeLink {
  source: any;
  target: any;
}

export interface TreeNode extends HierarchyPointNode<FamilyMember> {
  x0?: number;
  y0?: number;
}