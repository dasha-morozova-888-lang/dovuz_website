import React from "react";
import HeroForm from "../../components/home/HeroForm";
import ProgramsGrid from "../../components/home/ProgramsGrid";
import TeachersSlider from "../../components/home/TeachersSlider";
import { Link } from "react-router-dom";



const HomePage = () => {
  return (
    <main>
      <HeroForm />
      <ProgramsGrid />
      <TeachersSlider />
      <div className="consult_banner">
              <span>Получи консультацию по выбору программы</span>
              <Link to="/login" className="consult_arrow" aria-label="Оставить заявку">
                &rarr;
              </Link>
      </div>
    </main>
  );
};

export default HomePage;
