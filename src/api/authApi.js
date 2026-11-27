import axiosClient from "./axiosClient";

export const loginUser = async (credentials) => {
  const { data } = await axiosClient.post("/auth/login", credentials);
  return data;
};

export const registerUser = async (userData) => {
  const { data } = await axiosClient.post("/auth/register", userData);
  return data;
};
