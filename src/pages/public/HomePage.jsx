import React from "react";
import HeroForm from "../../components/home/HeroForm";
import ProgramsGrid from "../../components/home/ProgramsGrid";
import TeachersSlider from "../../components/home/TeachersSlider";

const HomePage = () => {
  return (
    <main>
      <HeroForm />
      <ProgramsGrid />
      <TeachersSlider />
    </main>
  );
};

export default HomePage;
