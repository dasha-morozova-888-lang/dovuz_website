import React, { useState } from 'react';
import "../styles/navbar.css";
import logoImg from "../items/LOGO1.png";

const Navbar = () => {
    const [isCatalogOpen, setIsCatalogOpen] = useState(false);

    return (
        <div className='navbar_back'>
            <div className='navbar_left'>
                <img src={logoImg} alt="Логотип ДОВУЗ" className='menu_img' />
                <div className='catalog_wrapper'>
                    <button 
                        className={`catalog_btn ${isCatalogOpen ? 'active' : ''}`} 
                        onClick={() => setIsCatalogOpen(!isCatalogOpen)}
                    >
                        <span className={`burger_icon ${isCatalogOpen ? 'active' : ''}`}>
                            <span></span>
                            <span></span>
                            <span></span>
                        </span>
                        <span className='menu_items'>Все курсы</span>
                    </button>
                    {isCatalogOpen && (
                        <div className='catalog_dropdown'>
                            <a href="/oge" onClick={() => setIsCatalogOpen(false)}>Подготовка к ОГЭ</a>
                            <a href="/ege" onClick={() => setIsCatalogOpen(false)}>Подготовка к ЕГЭ</a>
                            <a href="/olymp" onClick={() => setIsCatalogOpen(false)}>Олимпиады</a>
                        </div>
                    )}
                </div>

                <span className='menu_items'>Тренажёры</span>
                <span className='menu_items'>О нас</span>
            </div>

            <div className='navbar_right'>
                <input className='search_input' placeholder="Поиск" />
                <button className='btn_login'>Войти</button>
            </div>
        </div>
    );
}

export default Navbar;
