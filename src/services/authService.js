const USERS_KEY = 'dashora-users-v1'
const SESSION_KEY = 'dashora-session-v1'
const HASH_ITERATIONS = 210000

function readUsers() {
  const saved = localStorage.getItem(USERS_KEY)
  if (!saved) return []

  try {
    const users = JSON.parse(saved)
    if (!Array.isArray(users)) throw new Error()
    return users
  } catch {
    throw new Error('Saved account data could not be read. Clear this browser’s Dashora account data and try again.')
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function encode(bytes) {
  return btoa(String.fromCharCode(...bytes))
}

function decode(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0))
}

function requireCrypto() {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error('Secure browser cryptography is unavailable. Open Dashora on localhost or HTTPS.')
  }
}

async function derivePassword(password, salt) {
  requireCrypto()
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: HASH_ITERATIONS },
    key,
    256,
  )
  return new Uint8Array(bits)
}

function createSession(userId) {
  requireCrypto()
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    userId,
    token: encode(crypto.getRandomValues(new Uint8Array(32))),
  }))
}

function publicUser(user) {
  const { id, name, email, phone, address } = user
  return { id, name, email, phone, address }
}

function findSessionUser() {
  const saved = localStorage.getItem(SESSION_KEY)
  if (!saved) return null

  let session
  try {
    session = JSON.parse(saved)
  } catch {
    localStorage.removeItem(SESSION_KEY)
    return null
  }

  if (!session?.userId || !session?.token) {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
  const user = readUsers().find((item) => item.id === session.userId)
  if (!user) {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
  return publicUser(user)
}

export const authService = {
  getCurrentUser() {
    return findSessionUser()
  },

  async register({ name, email, password }) {
    const users = readUsers()
    const normalizedEmail = email.trim().toLowerCase()
    if (users.some((user) => user.email === normalizedEmail)) {
      throw new Error('An account with this email already exists. Sign in instead.')
    }

    const salt = crypto.getRandomValues(new Uint8Array(16))
    const passwordHash = await derivePassword(password, salt)
    const user = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      phone: '',
      address: '',
      salt: encode(salt),
      passwordHash: encode(passwordHash),
    }
    saveUsers([...users, user])
    createSession(user.id)
    return publicUser(user)
  },

  async signIn({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase()
    const user = readUsers().find((item) => item.email === normalizedEmail)
    if (!user) throw new Error('Email or password is incorrect.')

    const passwordHash = await derivePassword(password, decode(user.salt))
    const savedHash = decode(user.passwordHash)
    const matches = passwordHash.length === savedHash.length
      && passwordHash.reduce((difference, byte, index) => difference | (byte ^ savedHash[index]), 0) === 0
    if (!matches) throw new Error('Email or password is incorrect.')

    createSession(user.id)
    return publicUser(user)
  },

  updateProfile(userId, { name, phone, address }) {
    const users = readUsers()
    const index = users.findIndex((user) => user.id === userId)
    if (index < 0) throw new Error('Your account could not be found. Sign in again.')

    const updatedUser = {
      ...users[index],
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
    }
    users[index] = updatedUser
    saveUsers(users)
    return publicUser(updatedUser)
  },

  signOut() {
    localStorage.removeItem(SESSION_KEY)
  },
}
