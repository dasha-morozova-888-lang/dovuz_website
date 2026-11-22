import React from 'react';
import "../styles/navbar.css";

const Navbar = () => {
    return(
        <div className='navbar_back'>
            <div className='navbar_left'>
                <span className='menu_items'>LOGO</span>
                <span className='menu_items'>Все курсы</span>
                <span className='menu_items'>Тренажёры</span>
                <span className='menu_items'>О нас</span>
            </div>
            <div className='navbar_right'>
                <input className='search_input'></input>
                <button className='menu_items btn_login'>Войти</button>
            </div>
        </div>
    );
}
export default Navbar;