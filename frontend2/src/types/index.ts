// API Types
export interface APIKeyStatus {
  is_valid: boolean;
  has_key: boolean;
  message: string;
}

// Project Types
export type StepType = 'draft' | 'outline' | 'image' | 'pptx' | 'complete';
export type StyleType = 'business' | 'creative' | 'minimal' | 'colorful';

export interface Version {
  id: number;
  step: StepType;
  parent_version_id: number | null;
  snapshot: Record<string, any>;
  prompt: string | null;
  created_at: string;
}

export interface Project {
  id: number;
  name: string;
  topic: string;
  current_step: StepType;
  status: string;
  versions: Version[];
  created_at: string;
  updated_at: string;
}

export interface Template {
  id: number;
  name: string;
  category: 'personal' | 'uploaded' | 'generated';
  preview_image_path: string | null;
  style: string | null;
  slide_count: number;
  usage_count: number;
}

export interface Outline {
  title: string;
  subtitle?: string;
  sections: {
    title: string;
    points: string[];
    image_suggestion?: string;
  }[];
}

// Request Types
export interface CreateProjectRequest {
  topic: string;
  name?: string;
}

export interface GenerateOutlineRequest {
  project_id: number;
  additional_instructions?: string;
}

export interface GenerateImageRequest {
  project_id: number;
  version_id: number;
  style: StyleType;
}

export interface ConvertToPPTXRequest {
  project_id: number;
  version_id: number;
}

export interface SaveTemplateRequest {
  name: string;
  pptx_path: string;
  style: string;
  preview_image_path?: string | null;
  slide_count?: number;
}
