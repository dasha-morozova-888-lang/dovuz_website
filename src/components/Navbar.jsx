import React from 'react'

const Navbar = () => {
    return(
        <div className='navbar_back'>
            <span className='menu_items'>LOGO</span>
            <span className='menu_items'>Все курсы</span>
            <span className='menu_items'>Тренажёры</span>
            <span className='menu_items'>О нас</span>
            <button>Войти</button>
        </div>
    );
}
export default Navbar;