export interface Organization {
  id?: string;
  name: string;
  description?: string;
  logoUrl?: string;
  website?: string;
  adminUid: string;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  bio?: string;
  role?: string;
  orgId?: string;
  skills: { name: string; verified: boolean; verifiedBy?: string }[];
  githubUsername?: string;
  isPublic: boolean;
  trustScore: number;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Project {
  id?: string;
  title: string;
  description: string;
  orgId: string;
  status: 'active' | 'completed' | 'on-hold';
  startDate: string;
  endDate?: string;
  team: string[]; // List of user UIDs
}

export interface Contribution {
  id?: string;
  userId: string;
  projectId?: string;
  description: string;
  type: 'task' | 'milestone' | 'achievement' | 'commit' | 'project' | 'event';
  verified: boolean;
  verifiedBy?: string;
  proofUrl?: string;
  date: string;
  metadata?: any;
}
