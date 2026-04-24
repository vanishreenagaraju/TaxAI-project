const BASE = '/api'

async function request(method, path, body) {
  const options = {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  }
  if (body !== undefined) {
    options.body = JSON.stringify(body)
  }
  const res = await fetch(BASE + path, options)
  return res.json()
}

const post = (path, body) => request('POST', path, body)
const get  = (path)       => request('GET',  path)

async function authPost(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return res.json()
}

async function authGet(path) {
  const res = await fetch(path, {
    method: 'GET',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  })
  return res.json()
}

export const api = {
  // Auth
  me:     ()                => authGet('/me'),
  login:  (email, password) => authPost('/login',  { email, password }),
  signup: (email, password) => authPost('/signup', { email, password }),
  logout: ()                => authPost('/logout', {}),

  // Tax endpoints
  sampleData:      ()        => get('/data'),
  taxAdvice:       (payload) => post('/tax-advice',           payload),
  calculateTax:    (payload) => post('/calculate-tax',        payload),
  chat:            (message) => post('/chat',                 { message }),
  predictBracket:  (payload) => post('/predict-bracket',      payload),
  searchKnowledge: (query)   => post('/search-knowledge-base',{ query }),
  sendReport:      (payload) => post('/send-report',          payload),
}
