import axios from 'axios'

export const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'http://localhost:3000/api',
  timeout: 10000,
})

export function getError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message

    if (Array.isArray(message)) {
      return message.join(', ')
    }

    return message || error.message
  }

  return 'Something went wrong. Please try again.'
}