import { create } from 'zustand';
import type { Project, Template, StepType, Outline, StyleType } from '../types';
import * as api from '../api';

interface AppState {
  // API Key
  hasAPIKey: boolean;
  checkAPIKey: () => Promise<void>;
  setAPIKey: (key: string) => Promise<boolean>;

  // Current Project
  currentProject: Project | null;
  currentStep: StepType;
  outline: Outline | null;
  imagePath: string | null;
  pptxPath: string | null;
  currentStyle: StyleType | null;
  isGenerating: boolean;

  // Projects List
  projects: Project[];
  loadProjects: () => Promise<void>;

  // Templates
  templates: Template[];
  loadTemplates: () => Promise<void>;
  saveTemplate: (
    name: string,
    pptxPath: string,
    style: StyleType,
    previewImagePath?: string | null,
    slideCount?: number,
  ) => Promise<Template>;
  uploadTemplate: (file: File) => Promise<Template>;
  deleteTemplate: (id: number) => Promise<void>;
  useTemplate: (id: number) => Promise<Project>;

  // Workflow Actions
  createProject: (topic: string) => Promise<Project>;
  generateOutline: (additionalInstructions?: string) => Promise<void>;
  saveOutline: (outline: Outline) => Promise<void>;
  generateImage: (style: StyleType) => Promise<void>;
  convertToPPTX: () => Promise<void>;
  rollback: (versionId: number) => Promise<void>;

  // UI State
  error: string | null;
  setError: (error: string | null) => void;
}

const getLatestVersionByStep = (versions: Project['versions'], step: StepType) =>
  [...versions].reverse().find((version) => version.step === step) ?? null;

export const useStore = create<AppState>((set, get) => ({
  // API Key State
  hasAPIKey: false,

  checkAPIKey: async () => {
    try {
      const response = await api.getAPIKeyStatus();
      set({ hasAPIKey: response.data.has_key });
    } catch (error) {
      set({ hasAPIKey: false });
    }
  },

  setAPIKey: async (key: string) => {
    try {
      const response = await api.validateAPIKey(key);
      if (response.data.valid) {
        set({ hasAPIKey: true, error: null });
        return true;
      } else {
        set({ error: response.data.message });
        return false;
      }
    } catch (error: any) {
      set({ error: error.message || 'Failed to validate API key' });
      return false;
    }
  },

  // Current Project State
  currentProject: null,
  currentStep: 'draft',
  outline: null,
  imagePath: null,
  pptxPath: null,
  currentStyle: null,
  isGenerating: false,

  // Projects State
  projects: [],

  loadProjects: async () => {
    try {
      const response = await api.listProjects();
      set({ projects: response.data });
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  },

  // Templates State
  templates: [],

  loadTemplates: async () => {
    try {
      const response = await api.listTemplates();
      set({ templates: response.data, error: null });
    } catch (error: any) {
      set({ error: error.message || 'Failed to load templates' });
      console.error('Failed to load templates:', error);
    }
  },

  saveTemplate: async (
    name: string,
    pptxPath: string,
    style: StyleType,
    previewImagePath?: string | null,
    slideCount?: number,
  ) => {
    try {
      const response = await api.saveTemplate(
        name,
        pptxPath,
        style,
        previewImagePath,
        slideCount,
      );
      const template = response.data;
      set(state => ({
        templates: [template, ...state.templates],
        error: null,
      }));
      return template;
    } catch (error: any) {
      set({ error: error.message || 'Failed to save template' });
      throw error;
    }
  },

  uploadTemplate: async (file: File) => {
    try {
      const response = await api.uploadTemplate(file);
      const template = response.data;
      set(state => ({
        templates: [template, ...state.templates],
        error: null,
      }));
      return template;
    } catch (error: any) {
      set({ error: error.message || 'Failed to upload template' });
      throw error;
    }
  },

  deleteTemplate: async (id: number) => {
    try {
      await api.deleteTemplate(id);
      set(state => ({
        templates: state.templates.filter(template => template.id !== id),
        error: null,
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to delete template' });
      throw error;
    }
  },

  useTemplate: async (id: number) => {
    try {
      const response = await api.useTemplate(id);
      const project = response.data;
      const latestVersion = project.versions[project.versions.length - 1];
      const snapshot = latestVersion?.snapshot || {};

      set({
        currentProject: project,
        currentStep: project.current_step,
        outline: snapshot.outline || null,
        imagePath: snapshot.image_path || null,
        pptxPath: snapshot.pptx_path || null,
        currentStyle: snapshot.style || null,
        isGenerating: false,
        error: null,
      });

      return project;
    } catch (error: any) {
      set({ error: error.message || 'Failed to use template' });
      throw error;
    }
  },

  // Workflow Actions
  createProject: async (topic: string) => {
    set({ isGenerating: true, error: null });
    try {
      const response = await api.createProject(topic);
      const project = response.data;
      set({
        currentProject: project,
        currentStep: 'draft',
        outline: null,
        imagePath: null,
        pptxPath: null,
        currentStyle: null,
        isGenerating: false,
      });
      return project;
    } catch (error: any) {
      set({
        error: error.message || 'Failed to create project',
        isGenerating: false,
      });
      throw error;
    }
  },

  generateOutline: async (additionalInstructions?: string) => {
    const { currentProject } = get();
    if (!currentProject) return;

    set({ isGenerating: true, error: null });
    try {
      const response = await api.generateOutline(
        currentProject.id,
        additionalInstructions
      );
      const version = response.data;
      const outline = version.snapshot.outline;

      set({
        outline,
        currentStep: 'outline',
        currentProject: {
          ...currentProject,
          versions: [...currentProject.versions, version],
          current_step: 'outline',
        },
        isGenerating: false,
      });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to generate outline',
        isGenerating: false,
      });
    }
  },

  saveOutline: async (editedOutline: Outline) => {
    const { currentProject } = get();
    if (!currentProject) return;

    const outlineVersion = getLatestVersionByStep(currentProject.versions, 'outline');
    if (!outlineVersion) {
      set({ error: 'No outline found. Please generate an outline first.' });
      return;
    }

    set({ isGenerating: true, error: null });
    try {
      const response = await api.saveOutline(
        currentProject.id,
        outlineVersion.id,
        editedOutline,
      );
      const version = response.data;
      const outline = version.snapshot.outline;

      set({
        outline,
        imagePath: null,
        pptxPath: null,
        currentStyle: null,
        currentStep: 'outline',
        currentProject: {
          ...currentProject,
          versions: [...currentProject.versions, version],
          current_step: 'outline',
        },
        isGenerating: false,
      });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to save outline',
        isGenerating: false,
      });
      throw error;
    }
  },

  generateImage: async (style: StyleType) => {
    const { currentProject } = get();
    if (!currentProject) return;

    const outlineVersion = getLatestVersionByStep(currentProject.versions, 'outline');
    if (!outlineVersion) {
      set({ error: 'No outline found. Please generate an outline first.' });
      return;
    }

    set({ isGenerating: true, error: null });
    try {
      const response = await api.generateImage(
        currentProject.id,
        outlineVersion.id,
        style
      );
      const version = response.data;
      const imagePath = version.snapshot.image_path;

      set({
        imagePath,
        currentStyle: style,
        currentStep: 'image',
        currentProject: {
          ...currentProject,
          versions: [...currentProject.versions, version],
          current_step: 'image',
        },
        isGenerating: false,
      });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to generate image',
        isGenerating: false,
      });
    }
  },

  convertToPPTX: async () => {
    const { currentProject } = get();
    if (!currentProject) return;

    const imageVersion = getLatestVersionByStep(currentProject.versions, 'image');
    if (!imageVersion) {
      set({ error: 'No image found. Please generate an image first.' });
      return;
    }

    set({ isGenerating: true, error: null });
    try {
      const response = await api.convertToPPTX(
        currentProject.id,
        imageVersion.id
      );
      const version = response.data;
      const pptxPath = version.snapshot.pptx_path;

      set({
        pptxPath,
        currentStep: 'pptx',
        currentProject: {
          ...currentProject,
          versions: [...currentProject.versions, version],
          current_step: 'pptx',
        },
        isGenerating: false,
      });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to convert to PPTX',
        isGenerating: false,
      });
    }
  },

  rollback: async (versionId: number) => {
    set({ isGenerating: true, error: null });
    try {
      const response = await api.rollbackToVersion(versionId);
      const newVersion = response.data;

      set(state => {
        if (!state.currentProject) return state;

        const snapshot = newVersion.snapshot;
        return {
          currentStep: newVersion.step as StepType,
          outline: snapshot.outline || null,
          imagePath: snapshot.image_path || null,
          pptxPath: snapshot.pptx_path || null,
          currentStyle: snapshot.style || null,
          currentProject: {
            ...state.currentProject,
            versions: [...state.currentProject.versions, newVersion],
            current_step: newVersion.step,
          },
          isGenerating: false,
        };
      });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to rollback',
        isGenerating: false,
      });
    }
  },

  // UI State
  error: null,
  setError: (error) => set({ error }),
}));
