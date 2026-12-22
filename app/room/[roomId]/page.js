import RoomWorkspace from "@/components/RoomWorkspace";

export default async function RoomPage({ params }) {
  const { roomId } = await params;
  return <main className="room-page"><RoomWorkspace roomId={roomId} /></main>;
}
