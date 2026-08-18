import api from './axios'

export const getPublicSurvey = (slug) => api.get(`/public/surveys/${slug}`)
export const verifyRespondent = (slug, data) => api.post(`/public/surveys/${slug}/verify-respondent`, data)
export const submitResponse = (slug, data) => api.post(`/public/surveys/${slug}/responses`, data)
