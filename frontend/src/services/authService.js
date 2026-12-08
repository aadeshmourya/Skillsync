import api from "../api/axios";

export const requestOtp = async (email) => {
  const { data } = await api.post("/auth/request-otp", { email });
  return data;
};

export const verifyOtp = async (email, otp) => {
  const { data } = await api.post("/auth/verify-otp", { email, otp });
  return data; // { token, token_type, user: { id, email } }
};
