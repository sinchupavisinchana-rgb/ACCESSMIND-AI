
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json'
  }
})

export const checkBackend = async () => {
  const response = await api.get('/health')
  return response.data
}

export const scanWebsite = async (url) => {
  const response = await api.post('/api/v1/scan', { url })
  return response.data
}

export default api
