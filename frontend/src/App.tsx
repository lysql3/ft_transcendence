import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "./features/routes/AppRoutes";
import { useEffect } from "react";
import { getSocket } from "./lib/socket";
import { authClient } from "./features/auth/lib/authClient";

function App() {
  const { data: session } = authClient.useSession();
  const sessionId = session?.session.id;

  useEffect(() => {
    if (!sessionId) return;

    const s = getSocket();
    const onConnect = () => console.log("socket connected", s.id);
    const onError = (e: Error) => console.log("socket error", e.message);
    const onDisconnect = (reason: string) => console.log("socket disconnected", reason);

    s.on("connect", onConnect);
    s.on("connect_error", onError);
    s.on("disconnect", onDisconnect);
    s.connect();

    return () => {
      s.off("connect", onConnect);
      s.off("connect_error", onError);
      s.off("disconnect", onDisconnect);
      s.disconnect();
    };
  }, [sessionId]);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
