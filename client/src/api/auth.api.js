import api from './axios'

export const register = (data) => api.post('/auth/register', data)
export const login = (data) => api.post('/auth/login', data)
export const getMe = () => api.get('/auth/me')
export const logout = () => api.post('/auth/logout')
export const logoutAll = () => api.post('/auth/logout-all')

export const updateProfile = (userData) => api.put('/auth/profile', userData)

export const updatePassword = (passwords) => api.put('/auth/password', passwords)

export const forgotPassword = (data) => api.post('/auth/forgotpassword', data)

export const resetPassword = (token, passwords) => api.put(`/auth/resetpassword/${token}`, passwords)
