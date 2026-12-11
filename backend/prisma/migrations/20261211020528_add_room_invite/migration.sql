-- CreateEnum
CREATE TYPE "RoomInviteStatus" AS ENUM ('pending', 'accepted', 'declined');

-- CreateTable
CREATE TABLE "room_invite" (
    "id" SERIAL NOT NULL,
    "roomId" INTEGER NOT NULL,
    "inviterId" TEXT NOT NULL,
    "inviteeId" TEXT NOT NULL,
    "status" "RoomInviteStatus" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "room_invite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "room_invite_inviteeId_status_idx" ON "room_invite"("inviteeId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "room_invite_roomId_inviteeId_key" ON "room_invite"("roomId", "inviteeId");

-- AddForeignKey
ALTER TABLE "room_invite" ADD CONSTRAINT "room_invite_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_invite" ADD CONSTRAINT "room_invite_inviterId_fkey" FOREIGN KEY ("inviterId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_invite" ADD CONSTRAINT "room_invite_inviteeId_fkey" FOREIGN KEY ("inviteeId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
