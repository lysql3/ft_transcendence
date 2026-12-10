const activeRoomKey = "codearena:active-room";

export function rememberActiveRoom(code: string) {
  sessionStorage.setItem(activeRoomKey, code);
}

export function getRememberedRoomCode() {
  return sessionStorage.getItem(activeRoomKey);
}

export function forgetActiveRoom(code: string) {
  if (getRememberedRoomCode() === code) {
    sessionStorage.removeItem(activeRoomKey);
  }
}