import Room from "@/models/Room";

export async function getRoomOrThrow(roomId) {
  const room = await Room.findOne({ roomId, roomStatus: "ACTIVE" });
  if (!room) {
    const error = new Error("Room not found or closed");
    error.status = 404;
    throw error;
  }
  return room;
}

export function requireAdmin(room, userId) {
  if (room.adminId !== userId) {
    const error = new Error("Only this room’s admin can do that");
    error.status = 403;
    throw error;
  }
}
