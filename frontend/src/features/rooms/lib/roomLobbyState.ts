import type { JoinedRoom } from "../types/room";

export function roomLobbyState({
  durationSeconds,
  id,
  code,
  visibility,
  maxPlayers,
  creatorId,
  members,
}: JoinedRoom) {
  return { id, code, visibility, maxPlayers, timeLimit: durationSeconds / 60, creatorId, members };
}
