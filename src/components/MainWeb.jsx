import React from "react";
import "../styles/app.css";

const MainWeb = () => {
    return (
        <section className="programs_section">
        <h2>Программы подготовки</h2>
            <div className="programs_grid">
                <a href="/oge" className="program_card card_lime">Подготовка к ОГЭ</a>
                <a href="/ege" className="program_card card_lime">Подготовка к ЕГЭ</a>
                <a href="/free" className="program_card card_lime">Бесплатные курсы</a>
            
                <a href="/events" className="program_card card_lime">Мероприятия</a>
                <a href="/tasks" className="program_card card_lime">Тренажёры</a>
                <a href="/all_courses" className="program_card card_lavender">Все курсы</a>
            </div>
        </section>
    );
}
export default MainWeb;