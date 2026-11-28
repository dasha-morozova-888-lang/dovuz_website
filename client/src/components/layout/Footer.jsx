import React from "react";
import { Link } from "react-router-dom";
import "../../styles/footer.css";
import logoImg from "../../items/LOGO.svg";

const Footer = () => {
  return (
    <footer className="footer_wrapper">
      <div className="consult_banner">
        <span>Получи консультацию по выбору программы</span>
        <Link to="/login" className="consult_arrow" aria-label="Оставить заявку">
          &rarr;
        </Link>
      </div>

      <div className="footer_main">
        <div className="footer_col">
          <img src={logoImg} alt="Логотип ДОВУЗ" className="footer_logo" />
          <p className="footer_desc">
            Центр довузовской подготовки<br />
            КФ МГТУ им. Н.Э. Баумана
          </p>
        </div>

        <div className="footer_col">
          <h4>Направления</h4>
          <Link to="/catalog?category=oge">Подготовка к ОГЭ</Link>
          <Link to="/catalog?category=ege">Подготовка к ЕГЭ</Link>
          <Link to="/catalog?type=free">Бесплатные курсы</Link>
        </div>

        <div className="footer_col">
          <h4>Платформа</h4>
          <Link to="/catalog?type=trainers">Тренажёры</Link>
          <Link to="/about">О центре</Link>
          <Link to="/login">Личный кабинет</Link>
        </div>

        <div className="footer_col">
          <h4>Контакты</h4>
          <span>Адрес: Калужская область, г. Калуга, ул. Университетский Городок, зд. 1, каб. 1.52</span>
          <span>Телефоны: +7 (991) 328-92-17, +7 (991) 328-29-90, +7 (910) 861-27-43, +7 (910) 861-27-44 </span>
          <span>Электронный адрес (e-mail): do.kf@bmstu.ru </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
