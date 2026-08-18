import api from './axios'

export const getSurveys = () => api.get('/surveys')
export const getSurvey = (id) => api.get(`/surveys/${id}`)
export const createSurvey = (data) => api.post('/surveys', data)
export const updateSurvey = (id, data) => api.patch(`/surveys/${id}`, data)
export const deleteSurvey = (id) => api.delete(`/surveys/${id}`)
export const publishSurvey = (id) => api.post(`/surveys/${id}/publish`)
export const closeSurvey = (id) => api.post(`/surveys/${id}/close`)
