import { createContext, useContext, useState, useEffect } from "react";
import { requestOtp, verifyOtp } from "../services/authService";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Rehydrate session from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem("currentUser");
    const token = localStorage.getItem("token");
    if (storedUser && token) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  /**
   * Step 1 — request OTP. Returns { success, message }.
   */
  const sendOtp = async (email) => {
    const data = await requestOtp(email);
    return data;
  };

  /**
   * Step 2 — verify OTP. On success, persists token + user.
   */
  const confirmOtp = async (email, otp) => {
    const data = await verifyOtp(email, otp);
    localStorage.setItem("token", data.token);
    localStorage.setItem("currentUser", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("currentUser");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, sendOtp, confirmOtp, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
