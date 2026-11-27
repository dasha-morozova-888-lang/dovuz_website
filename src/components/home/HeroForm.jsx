import React, { useState } from "react";
import "../../styles/app.css";

const HeroForm = () => {
  const [fullName, setFullName] = useState("");
  const [grade, setGrade] = useState("");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName || !grade || !email) return;
    setSubmitted(true);
    setFullName("");
    setGrade("");
    setEmail("");
  };

  return (
    <section className="main_form_part">
      <h1>Начни готовиться к экзаменам прямо сейчас!</h1>

      {submitted ? (
        <div className="form_success_msg">
          Спасибо! Заявка принята — куратор центра свяжется с тобой по почте.
        </div>
      ) : (
        <form className="main_form" onSubmit={handleSubmit}>
          <div id="form_inputs">
            <input
              placeholder="ФИО"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />

            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              required
            >
              <option value="" disabled hidden>
                В каком ты классе?
              </option>
              <option value="8">8 класс</option>
              <option value="9">9 класс</option>
              <option value="10">10 класс</option>
              <option value="11">11 класс</option>
            </select>

            <input
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <button type="submit">Оставить заявку</button>
          </div>
        </form>
      )}
    </section>
  );
};

export default HeroForm;
