export type RoomMember = {
  userId: string;
  user?: {
    username: string | null;
    image: string | null;
  };
};

export type RoomLobbyState = {
  visibility: "public" | "private";
  maxPlayers: number;
  timeLimit: number;
  code?: string;
  id?: number;
  creatorId?: string;
  members?: RoomMember[];
  status?: "waiting" | "in_progress";
};

export type JoinedRoom = {
  id: number;
  code: string;
  creatorId: string;
  visibility: RoomLobbyState["visibility"];
  maxPlayers: number;
  durationSeconds: number;
  members: RoomMember[];
};

export type ActiveRoom = JoinedRoom & {
  status: "waiting" | "in_progress";
  startedAt: string | null;
  endsAt: string | null;
  problem: { slug: string } | null;
};
