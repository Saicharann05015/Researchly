import api from './axios'

export const register = (data) => api.post('/auth/register', data)
export const login = (data) => api.post('/auth/login', data)
export const getMe = () => api.get('/auth/me')
export const logout = async () => {
  const { data } = await api.post('/auth/logout')
  return data
}

export const updateProfile = async (userData) => {
  const { data } = await api.put('/auth/profile', userData)
  return data
}

export const updatePassword = async (passwords) => {
  const { data } = await api.put('/auth/password', passwords)
  return data
}
