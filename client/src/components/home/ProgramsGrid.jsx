import React from "react";
import { Link } from "react-router-dom";
import "../../styles/app.css";

const ProgramsGrid = () => {
  return (
    <section className="programs_section">
      <h2>Программы подготовки</h2>
      <div className="programs_grid">
        <Link to="/catalog?category=oge" className="program_card card_lime">
          Подготовка к ОГЭ
        </Link>
        <Link to="/catalog?category=ege" className="program_card card_lime">
          Подготовка к ЕГЭ
        </Link>
        <Link to="/catalog?type=free" className="program_card card_lime">
          Бесплатные курсы
        </Link>
        <Link to="/catalog?type=events" className="program_card card_lime">
          Мероприятия
        </Link>
        <Link to="/catalog?type=trainers" className="program_card card_lime">
          Тренажёры
        </Link>
        <Link to="/catalog" className="program_card card_lavender">
          Все курсы
        </Link>
      </div>
    </section>
  );
};

export default ProgramsGrid;
