import api from './axios'

export const getResponses = (surveyId, params) =>
  api.get(`/surveys/${surveyId}/responses`, { params })

export const getResponse = (surveyId, responseId) =>
  api.get(`/surveys/${surveyId}/responses/${responseId}`)

export const getAnalytics = (surveyId) =>
  api.get(`/surveys/${surveyId}/analytics`)

export const exportCSV = (surveyId) =>
  api.get(`/surveys/${surveyId}/export`, { responseType: 'blob' })
