import { useEffect } from "react";
import { useDispatch } from "react-redux";

import AppRoutes from "./routes/AppRoutes";
import { getAuthSession } from "./services/auth.service";
import { loginSuccess, authCheckComplete } from "./features/auth/authSlice.js";

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    let isMounted = true;

    const hydrateAuthSession = async () => {
      try {
        const response = await getAuthSession();

        if (!isMounted) return;

        if (response?.data?.authenticated && response?.data?.user) {
          dispatch(loginSuccess(response.data.user));
        } else {
          dispatch(authCheckComplete());
        }
      } catch {
        if (isMounted) {
          dispatch(authCheckComplete());
        }
      }
    };

    hydrateAuthSession();

    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  return <AppRoutes />;
}

export default App;
