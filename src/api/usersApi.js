import axiosClient from "./axiosClient";

export const getParentDashboard = async (parentId) => {
  const { data } = await axiosClient.get(`/parent/${parentId}/dashboard`);
  return data;
};

export const linkChildAccount = async (parentId, childEmail) => {
  const { data } = await axiosClient.post("/parent/link-child", {
    parent_id: parentId,
    child_email: childEmail,
  });
  return data;
};

export const getTeacherDashboard = async (teacherId) => {
  const { data } = await axiosClient.get(`/teacher/${teacherId}/dashboard`);
  return data;
};

export const getTutorGroups = async (tutorId) => {
  const { data } = await axiosClient.get(`/tutor/${tutorId}/groups`);
  return data;
};

export const getGroupMonitoring = async (groupId) => {
  const { data } = await axiosClient.get(`/groups/${groupId}/monitoring`);
  return data;
};

export const getUserNotifications = async (userId) => {
  const { data } = await axiosClient.get(`/notifications/${userId}`);
  return data;
};

export const markNotificationRead = async (notificationId) => {
  const { data } = await axiosClient.patch(`/notifications/${notificationId}/read`);
  return data;
};
