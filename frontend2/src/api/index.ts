import axios from 'axios';

const API_BASE_URL = 'http://localhost:8001/api';
const FILES_BASE_URL = 'http://localhost:8001/files';

export const getFileUrl = (filePath: string) => {
  const normalizedPath = filePath.replaceAll('\\', '/');
  const dataIndex = normalizedPath.indexOf('data/');
  const relativePath = dataIndex >= 0
    ? normalizedPath.slice(dataIndex + 'data/'.length)
    : normalizedPath.replace(/^\/+/, '');

  return `${FILES_BASE_URL}/${relativePath}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// API Key
export const validateAPIKey = (apiKey: string) =>
  api.post('/key/validate', { api_key: apiKey });

export const getAPIKeyStatus = () =>
  api.get('/key/status');

export const deleteAPIKey = () =>
  api.delete('/key');

// Projects
export const listProjects = () =>
  api.get('/projects');

export const getProject = (id: number) =>
  api.get(`/projects/${id}`);

export const deleteProject = (id: number) =>
  api.delete(`/projects/${id}`);

// Workflow
export const createProject = (topic: string, name?: string) =>
  api.post('/workflow/project', { topic, name });

export const generateOutline = (projectId: number, additionalInstructions?: string) =>
  api.post('/workflow/outline', {
    project_id: projectId,
    additional_instructions: additionalInstructions,
  });

export const saveOutline = (projectId: number, versionId: number, outline: unknown) =>
  api.post('/workflow/outline/save', {
    project_id: projectId,
    version_id: versionId,
    outline,
  });

export const generateImage = (projectId: number, versionId: number, style: string) =>
  api.post('/workflow/image', {
    project_id: projectId,
    version_id: versionId,
    style,
  });

export const convertToPPTX = (projectId: number, versionId: number) =>
  api.post('/workflow/pptx', {
    project_id: projectId,
    version_id: versionId,
  });

export const rollbackToVersion = (versionId: number) =>
  api.post(`/workflow/rollback/${versionId}`);

// Templates
export const listTemplates = () =>
  api.get('/templates');

export const saveTemplate = (
  name: string,
  pptxPath: string,
  style: string,
  previewImagePath?: string | null,
  slideCount?: number,
) => api.post('/templates', {
  name,
  pptx_path: pptxPath,
  style,
  preview_image_path: previewImagePath,
  slide_count: slideCount,
});

export const uploadTemplate = (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/templates/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const useTemplate = (id: number) =>
  api.post(`/templates/${id}/use`);

export const downloadTemplate = (id: number) =>
  api.get(`/templates/${id}/download`, { responseType: 'blob' });

export const deleteTemplate = (id: number) =>
  api.delete(`/templates/${id}`);

export default api;
