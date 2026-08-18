import axios from 'axios'

// Single Axios instance — cookies sent automatically via `withCredentials`
const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// Response interceptor: unwrap data or throw a clean error message
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.'
    const customError = new Error(message)
    customError.status = error.response?.status
    return Promise.reject(customError)
  }
)

export default api
