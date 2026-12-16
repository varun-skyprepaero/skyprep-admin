import { apiClient } from '@/lib/http/api-client'

/** @param {import('axios').AxiosResponse} res */
function unwrap(res) {
  const body = res.data
  if (!body?.success) {
    const err = new Error(typeof body?.message === 'string' ? body.message : 'Request failed')
    err.response = { data: body }
    throw err
  }
  return body.data
}

/**
 * @param {{
 *   provider?: string,
 *   feature?: string,
 *   status?: string,
 *   page?: number,
 *   pageSize?: number,
 * }} params
 */
export async function fetchAiUsage(params = {}) {
  const res = await apiClient.get('/ai/usage', { params })
  return unwrap(res)
}
