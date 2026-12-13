type JoinedRoom = {
  id: number;
  code: string;
  visibility: "public" | "private";
  maxPlayers: number;
  durationSeconds: number;
  creatorId: string;
  members: {
    userId: string;
    user?: { username: string | null; image: string | null };
  }[];
};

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
