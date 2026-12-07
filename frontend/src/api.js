export async function api(path, options = {}) {
  const request = { ...options, credentials: 'same-origin' }
  if (options.body && !(options.body instanceof FormData)) {
    request.headers = { 'Content-Type': 'application/json' }
    request.body = JSON.stringify(options.body)
  }
  const response = await fetch('/api' + path, request)
  const data = await response.json()
  if (!response.ok) {
    const error = new Error(data.message || 'Cererea nu a reușit.')
    error.status = response.status
    throw error
  }
  return data
}
