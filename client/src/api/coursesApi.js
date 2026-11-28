import axiosClient from "./axiosClient";

export const getAllCourses = async () => {
  const { data } = await axiosClient.get("/courses");
  return data;
};

export const getTeachers = async () => {
  const { data } = await axiosClient.get("/teachers");
  return data;
};

export const applyForCourse = async (userId, courseId) => {
  const { data } = await axiosClient.post("/applications", {
    user_id: userId,
    course_id: courseId,
  });
  return data;
};

export const getCourseStructure = async (courseId, userId) => {
  const { data } = await axiosClient.get(`/courses/${courseId}/structure`, {
    params: { userId },
  });
  return data;
};

export const getStudentCourses = async (userId) => {
  const { data } = await axiosClient.get(`/student/${userId}/courses`);
  return data;
};

export const createLesson = async (lessonData) => {
  const { data } = await axiosClient.post("/teacher/lessons", lessonData);
  return data;
};

export const createCourse = async (courseData) => {
  const { data } = await axiosClient.post("/admin/courses", courseData);
  return data;
};

export const getAdminApplications = async () => {
  const { data } = await axiosClient.get("/admin/applications");
  return data;
};

export const approveApplication = async (appId, groupId) => {
  const { data } = await axiosClient.patch(`/admin/applications/${appId}/approve`, {
    group_id: groupId ? Number(groupId) : null,
  });
  return data;
};

