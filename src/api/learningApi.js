import axiosClient from "./axiosClient";

export const getTestById = async (testId) => {
  const { data } = await axiosClient.get(`/tests/${testId}`);
  return data;
};

export const submitTest = async (testId, userId, answers) => {
  const { data } = await axiosClient.post(`/tests/${testId}/submit`, {
    user_id: userId,
    answers,
  });
  return data;
};

// Домашние работы
export const submitHomework = async (workData) => {
  const { data } = await axiosClient.post("/works/submit", workData);
  return data;
};

export const gradeHomework = async (workId, score, teacherComment) => {
  const { data } = await axiosClient.patch(`/works/${workId}/grade`, {
    score,
    teacher_comment: teacherComment,
  });
  return data;
};
