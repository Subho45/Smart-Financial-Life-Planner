const KEYS = {
  user: 'sflp:user',
  input: 'sflp:input',
}

function safeJsonParse(value) {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

export function loadUser() {
  const raw = localStorage.getItem(KEYS.user)
  return raw ? safeJsonParse(raw) : null
}

export function saveUser(user) {
  localStorage.setItem(KEYS.user, JSON.stringify(user))
}

export function clearUser() {
  localStorage.removeItem(KEYS.user)
}

export function loadInput() {
  const raw = localStorage.getItem(KEYS.input)
  return raw ? safeJsonParse(raw) : null
}

export function saveInput(input) {
  localStorage.setItem(KEYS.input, JSON.stringify(input))
}

export function clearInput() {
  localStorage.removeItem(KEYS.input)
}

export function clearAll() {
  clearUser()
  clearInput()
}

