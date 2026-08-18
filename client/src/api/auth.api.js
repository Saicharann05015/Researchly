import api from './axios'

export const register = (data) => api.post('/auth/register', data)
export const login = (data) => api.post('/auth/login', data)
export const getMe = () => api.get('/auth/me')
export const logout = () => api.post('/auth/logout')

export const updateProfile = (userData) => api.put('/auth/profile', userData)

export const updatePassword = (passwords) => api.put('/auth/password', passwords)
