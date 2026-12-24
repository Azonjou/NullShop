export function read(key, valid = Number.isSafeInteger) {
  try {
    const values = JSON.parse(localStorage.getItem('nullshop.' + key))
    return [...new Set(values.filter(valid))]
  } catch {
    return []
  }
}

export function save(key, values) {
  try {
    localStorage.setItem('nullshop.' + key, JSON.stringify(values))
  } catch {
    /* Хранилище может быть отключено. */
  }
  return values
}

export function remember(key, value, previous = read(key), limit = 5) {
  return save(key, [value, ...previous.filter(item => item !== value)].slice(0, limit))
}
